import type { LangCode } from "@/lib/i18n";
import { localizePublicPhrase } from "@/lib/public-copy";

const textSources = new WeakMap<Text, string>();
const textOutputs = new WeakMap<Text, string>();
const attrSources = new WeakMap<Element, Map<string, string>>();
const attrOutputs = new WeakMap<Element, Map<string, string>>();
const ATTRS = ["placeholder", "title", "aria-label", "alt"] as const;

function translateTextNode(node: Text, lang: LangCode) {
  const current = node.nodeValue ?? "";
  const previousOutput = textOutputs.get(node);
  const source = previousOutput === current ? (textSources.get(node) ?? current) : current;
  if (!source.trim()) return;
  textSources.set(node, source);
  const leading = source.match(/^\s*/)?.[0] ?? "";
  const trailing = source.match(/\s*$/)?.[0] ?? "";
  const phrase = source.trim();
  const translated = localizePublicPhrase(lang, phrase);
  const output = leading + translated + trailing;
  if (output !== current) {
    textOutputs.set(node, output);
    node.nodeValue = output;
  } else {
    textOutputs.set(node, current);
  }
}

function translateElementAttributes(element: Element, lang: LangCode) {
  let sources = attrSources.get(element);
  let outputs = attrOutputs.get(element);
  if (!sources) { sources = new Map(); attrSources.set(element, sources); }
  if (!outputs) { outputs = new Map(); attrOutputs.set(element, outputs); }
  for (const attr of ATTRS) {
    const current = element.getAttribute(attr);
    if (current == null) continue;
    const source = outputs.get(attr) === current ? (sources.get(attr) ?? current) : current;
    sources.set(attr, source);
    const translated = localizePublicPhrase(lang, source.trim());
    outputs.set(attr, translated);
    if (translated !== current) element.setAttribute(attr, translated);
  }
}

export function localizePublicDom(lang: LangCode) {
  if (typeof document === "undefined") return () => {};
  const path = window.location.pathname;
  if (path === "/admin" || path.startsWith("/admin/") || path === "/x") return () => {};
  const root = document.body;
  const translateSubtree = (element: Element) => {
    if (element.matches("script,style,noscript,textarea,input,[contenteditable='true'],[data-no-localize]")) return;
    translateElementAttributes(element, lang);
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent || parent.closest("script,style,noscript,textarea,input,[contenteditable='true'],[data-no-localize]")) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const nodes: Text[] = [];
    while (walker.nextNode()) nodes.push(walker.currentNode as Text);
    nodes.forEach((node) => translateTextNode(node, lang));
  };
  translateSubtree(root);
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === "characterData" && record.target instanceof Text) {
        translateTextNode(record.target, lang);
      }
      for (const node of Array.from(record.addedNodes)) {
        if (node instanceof Element) translateSubtree(node);
        else if (node instanceof Text && node.parentElement && !node.parentElement.closest("script,style,noscript,textarea,input,[contenteditable='true'],[data-no-localize]")) translateTextNode(node, lang);
      }
      if (record.type === "attributes" && record.target instanceof Element) translateElementAttributes(record.target, lang);
    }
  });
  observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS] });
  return () => observer.disconnect();
}
