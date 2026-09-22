-- Live Android telemetry is a first-class, verified source.
ALTER TABLE public.calibrations DROP CONSTRAINT IF EXISTS calibrations_data_source_check;
ALTER TABLE public.calibrations
  ADD CONSTRAINT calibrations_data_source_check
  CHECK (data_source IN ('API','BRIDGE','UPLOAD','VERIFIED','ESTIMATED'));

ALTER TABLE public.devices DROP CONSTRAINT IF EXISTS devices_source_check;
ALTER TABLE public.devices
  ADD CONSTRAINT devices_source_check
  CHECK (source IN ('API','BRIDGE','UPLOAD','VERIFIED','ESTIMATED'));
