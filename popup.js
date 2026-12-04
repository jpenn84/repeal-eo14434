(function () {
  "use strict";

  const toggle = document.getElementById("enabled-toggle");
  const statusBox = document.getElementById("status-box");
  const statusText = document.getElementById("status-text");

  function setStatus(state, message) {
    statusBox.dataset.state = state;
    statusText.textContent = message;
  }

  function formatCount(count) {
    return count === 1 ? "1 replacement" : count + " replacements";
  }

  function refreshTabStatus(isEnabled) {
    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      const tab = tabs && tabs[0];
      if (!tab || !tab.url) {
        setStatus("neutral", "Only runs on .gov websites");
        return;
      }

      let hostname = "";
      try {
        const url = new URL(tab.url);
        if (url.protocol !== "http:" && url.protocol !== "https:") {
          setStatus("neutral", "Only runs on .gov websites");
          return;
        }
        hostname = url.hostname;
      } catch (_err) {
        setStatus("neutral", "Only runs on .gov websites");
        return;
      }

      if (!globalThis.RepealEO14434 || !globalThis.RepealEO14434.isGovHostname(hostname)) {
        setStatus("neutral", "Inactive on non-.gov sites");
        return;
      }

      if (!isEnabled) {
        setStatus("paused", "Paused on " + hostname);
        return;
      }

      chrome.tabs.sendMessage(
        tab.id,
        { type: "GET_STATUS" },
        { frameId: 0 },
        function (response) {
          if (chrome.runtime.lastError || !response) {
            setStatus("neutral", "Reload " + hostname + " to activate");
            return;
          }
          if (!response.enabled) {
            setStatus("paused", "Paused on " + hostname);
            return;
          }
          setStatus(
            "active",
            "Active on " + hostname + " (" + formatCount(response.replacements) + ")"
          );
        }
      );
    });
  }

  chrome.storage.sync.get({ enabled: true }, function (items) {
    const isEnabled = Boolean(items.enabled);
    toggle.checked = isEnabled;
    refreshTabStatus(isEnabled);
  });

  toggle.addEventListener("change", function () {
    const isEnabled = toggle.checked;
    chrome.storage.sync.set({ enabled: isEnabled }, function () {
      // Allow the content script a brief moment to apply or restore before reading count.
      setTimeout(function () {
        refreshTabStatus(isEnabled);
      }, 60);
    });
  });
})();
