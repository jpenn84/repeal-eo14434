(function () {
  "use strict";

  const api = globalThis.RepealEO14434;
  if (!api || !api.isGovHostname(window.location.hostname)) {
    return;
  }

  const FORBIDDEN_TAGS = new Set([
    "SCRIPT",
    "STYLE",
    "NOSCRIPT",
    "TEXTAREA",
    "INPUT",
    "SELECT",
    "OPTION",
    "CODE",
    "PRE",
    "SVG",
    "MATH",
    "TEMPLATE",
  ]);

  const originalTextMap = new WeakMap();
  const replacedTextMap = new WeakMap();
  const nodeCountMap = new WeakMap();

  let enabled = true;
  let originalTitle = null;
  let replacedTitle = null;
  let titleCount = 0;
  let observer = null;

  function shouldSkipElement(element) {
    let current = element;
    while (current) {
      if (FORBIDDEN_TAGS.has(current.tagName)) {
        return true;
      }
      if (current.isContentEditable) {
        return true;
      }
      current = current.parentElement;
    }
    return false;
  }

  function processTextNode(node) {
    if (!node || node.nodeType !== Node.TEXT_NODE) {
      return;
    }
    const parent = node.parentElement;
    if (!parent || shouldSkipElement(parent)) {
      return;
    }

    const sourceText = originalTextMap.has(node)
      ? originalTextMap.get(node)
      : node.nodeValue;

    if (!sourceText) {
      return;
    }

    const { text, count } = api.replaceTextWithCount(sourceText);
    if (count > 0) {
      if (!originalTextMap.has(node)) {
        originalTextMap.set(node, sourceText);
      }
      replacedTextMap.set(node, text);
      nodeCountMap.set(node, count);
      if (text !== node.nodeValue) {
        node.nodeValue = text;
      }
    }
  }

  function processTree(root) {
    if (!root) {
      return;
    }

    if (root.nodeType === Node.TEXT_NODE) {
      processTextNode(root);
      return;
    }

    if (root.nodeType === Node.ELEMENT_NODE && shouldSkipElement(root)) {
      return;
    }

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent || shouldSkipElement(parent)) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      },
    });

    let currentNode = walker.nextNode();
    while (currentNode) {
      processTextNode(currentNode);
      currentNode = walker.nextNode();
    }
  }

  function processTitle() {
    const currentTitle = document.title;
    if (!currentTitle) {
      return;
    }
    const sourceTitle = originalTitle !== null ? originalTitle : currentTitle;
    const { text, count } = api.replaceTextWithCount(sourceTitle);
    if (count > 0) {
      if (originalTitle === null) {
        originalTitle = sourceTitle;
      }
      replacedTitle = text;
      titleCount = count;
      if (text !== currentTitle) {
        document.title = text;
      }
    }
  }

  function restoreAll() {
    if (originalTitle !== null) {
      document.title = originalTitle;
      originalTitle = null;
      replacedTitle = null;
      titleCount = 0;
    }

    if (document.body) {
      const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT
      );
      let currentNode = walker.nextNode();
      while (currentNode) {
        if (originalTextMap.has(currentNode)) {
          currentNode.nodeValue = originalTextMap.get(currentNode);
          originalTextMap.delete(currentNode);
          replacedTextMap.delete(currentNode);
          nodeCountMap.delete(currentNode);
        }
        currentNode = walker.nextNode();
      }
    }
  }

  function countActiveReplacements() {
    let total = titleCount;
    if (!document.body) {
      return total;
    }
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT
    );
    let currentNode = walker.nextNode();
    while (currentNode) {
      const nodeCount = nodeCountMap.get(currentNode);
      if (nodeCount) {
        total += nodeCount;
      }
      currentNode = walker.nextNode();
    }
    return total;
  }

  function handleTitleMutation() {
    if (replacedTitle !== null && document.title === replacedTitle) {
      return;
    }
    originalTitle = null;
    replacedTitle = null;
    titleCount = 0;
    processTitle();
  }

  function startObserver() {
    if (observer || !document.documentElement) {
      return;
    }
    observer = new MutationObserver(function (mutations) {
      if (!enabled) {
        return;
      }
      for (const mutation of mutations) {
        if (mutation.type === "characterData") {
          const target = mutation.target;
          if (target.parentElement && target.parentElement.tagName === "TITLE") {
            handleTitleMutation();
          } else if (replacedTextMap.get(target) !== target.nodeValue) {
            originalTextMap.delete(target);
            replacedTextMap.delete(target);
            nodeCountMap.delete(target);
            processTextNode(target);
          }
        } else if (mutation.type === "childList") {
          if (
            mutation.target &&
            mutation.target.nodeType === Node.ELEMENT_NODE &&
            mutation.target.tagName === "TITLE"
          ) {
            handleTitleMutation();
            continue;
          }
          for (const added of mutation.addedNodes) {
            if (
              added.nodeType === Node.ELEMENT_NODE &&
              added.tagName === "TITLE"
            ) {
              handleTitleMutation();
            } else {
              processTree(added);
            }
          }
        }
      }
    });

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }

  function stopObserver() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
  }

  function enableExtension() {
    enabled = true;
    processTitle();
    if (document.body) {
      processTree(document.body);
    }
    startObserver();
  }

  function disableExtension() {
    enabled = false;
    stopObserver();
    restoreAll();
  }

  if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.sync) {
    chrome.storage.sync.get({ enabled: true }, function (items) {
      if (items.enabled) {
        enableExtension();
      } else {
        enabled = false;
      }
    });

    chrome.storage.onChanged.addListener(function (changes, areaName) {
      if (areaName !== "sync" || !changes.enabled) {
        return;
      }
      if (changes.enabled.newValue) {
        enableExtension();
      } else {
        disableExtension();
      }
    });
  } else {
    enableExtension();
  }

  if (
    window === window.top &&
    typeof chrome !== "undefined" &&
    chrome.runtime &&
    chrome.runtime.onMessage
  ) {
    chrome.runtime.onMessage.addListener(function (message, _sender, sendResponse) {
      if (message && message.type === "GET_STATUS") {
        sendResponse({
          enabled,
          hostname: window.location.hostname,
          replacements: enabled ? countActiveReplacements() : 0,
        });
      }
    });
  }
})();
