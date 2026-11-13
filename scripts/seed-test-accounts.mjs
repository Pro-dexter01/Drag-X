import { createClient } from "@supabase/supabase-js";

const PRODUCTION_PROJECT_REFS = new Set([
  "zlavcpkvmvunazqnjcij",
]);

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

function assertEmail(value, name) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    throw new Error(`${name} must be a valid email address.`);
  }
  return value;
}

function assertPassword(value, name) {
  if (value.length < 16 || value.length > 128) {
    throw new Error(`${name} must be between 16 and 128 characters.`);
  }
  return value;
}

async function findUserByEmail(admin, email) {
  for (let page = 1; page <= 10; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage: 1000,
    });
    if (error) throw new Error("Could not inspect existing test users.");
    const found = data.users.find(
      (user) => user.email?.toLowerCase() === email.toLowerCase(),
    );
    if (found) return found;
    if (data.users.length < 1000) return null;
  }
  throw new Error("Too many Auth users to safely locate the requested test account.");
}

async function ensureUser(admin, { email, password, role, displayName }) {
  let user = await findUserByEmail(admin, email);

  if (!user) {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        display_name: displayName,
        test_account: true,
        test_role: role,
      },
    });
    if (error || !data.user) {
      throw new Error(`Could not create the ${role} test account. Check the test project's Auth configuration.`);
    }
    user = data.user;
  }

  // The database trigger creates the profile and default "user" role.
  // These idempotent writes only grant the intended role in this test project.
  const { error: profileError } = await admin
    .from("profiles")
    .upsert(
      {
        id: user.id,
        email,
        display_name: displayName,
        username: displayName.toLowerCase().replace(/[^a-z0-9_]/g, "_"),
        status: "ACTIVE",
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" },
    );
  if (profileError) throw new Error(`Could not prepare the ${role} test profile.`);

  const { error: roleError } = await admin
    .from("user_roles")
    .upsert(
      { user_id: user.id, role },
      { onConflict: "user_id,role", ignoreDuplicates: true },
    );
  if (roleError) throw new Error(`Could not assign the ${role} test role.`);

  return user.id;
}

async function main() {
  if (process.env.DRAGX_ENVIRONMENT !== "test") {
    throw new Error("Refusing to run: set DRAGX_ENVIRONMENT=test explicitly.");
  }

  const expectedRef = required("DRAGX_TEST_SUPABASE_PROJECT_REF");
  const supabaseUrl = required("SUPABASE_URL");
  const serviceRoleKey = required("SUPABASE_SERVICE_ROLE_KEY");
  const customerEmail = assertEmail(
    required("TEST_CUSTOMER_EMAIL"),
    "TEST_CUSTOMER_EMAIL",
  );
  const customerPassword = assertPassword(
    required("TEST_CUSTOMER_PASSWORD"),
    "TEST_CUSTOMER_PASSWORD",
  );
  const adminEmail = assertEmail(
    required("TEST_ADMIN_EMAIL"),
    "TEST_ADMIN_EMAIL",
  );
  const adminPassword = assertPassword(
    required("TEST_ADMIN_PASSWORD"),
    "TEST_ADMIN_PASSWORD",
  );

  if (customerEmail.toLowerCase() === adminEmail.toLowerCase()) {
    throw new Error("Customer and admin test accounts must use different email addresses.");
  }

  const parsedUrl = new URL(supabaseUrl);
  const actualRef = parsedUrl.hostname.split(".")[0];
  if (
    parsedUrl.protocol !== "https:" ||
    actualRef !== expectedRef ||
    PRODUCTION_PROJECT_REFS.has(actualRef)
  ) {
    throw new Error("Refusing to run: SUPABASE_URL does not match the approved non-production project ref.");
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const customerId = await ensureUser(admin, {
    email: customerEmail,
    password: customerPassword,
    role: "user",
    displayName: "DRAG X Test Customer",
  });
  const adminId = await ensureUser(admin, {
    email: adminEmail,
    password: adminPassword,
    role: "admin",
    displayName: "DRAG X Test Admin",
  });

  console.log("Non-production test accounts are ready.");
  console.log(`Customer account: ${customerEmail} (${customerId})`);
  console.log(`Admin account: ${adminEmail} (${adminId})`);
  console.log("Passwords and service credentials were not printed.");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Test account setup failed.");
  process.exitCode = 1;
});
