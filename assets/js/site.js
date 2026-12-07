/* pradykar.com, site script. Version 5, December 2026.
   The site works without this file; it only adds the uptime-band reveal,
   the copy-bio button, the latest digest headlines on the home page
   and the footer year. */
(function () {
  "use strict";

  // Career uptime band: the bars rise once, when the band scrolls into view.
  var bars = document.querySelector(".bars");
  if (bars) {
    var reveal = function () {
      bars.classList.add("is-live");
    };
    if ("IntersectionObserver" in window) {
      var observer = new IntersectionObserver(
        function (entries) {
          if (entries.some(function (entry) { return entry.isIntersecting; })) {
            reveal();
            observer.disconnect();
          }
        },
        { threshold: 0.35 }
      );
      observer.observe(bars);
    } else {
      reveal();
    }
  }

  // Copy-to-clipboard buttons (speaker bio on the About page).
  var copyButtons = document.querySelectorAll("[data-copy-target]");
  Array.prototype.forEach.call(copyButtons, function (button) {
    button.addEventListener("click", function () {
      var source = document.getElementById(button.getAttribute("data-copy-target"));
      var status = document.getElementById(button.getAttribute("data-copy-status"));
      if (!source) return;
      var text = source.innerText.trim();
      var done = function (message) {
        if (status) status.textContent = message;
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(
          function () { done("Bio copied to your clipboard."); },
          function () { done("Copy failed. Select the bio text and copy it instead."); }
        );
      } else {
        done("Select the bio text and copy it.");
      }
    });
  });

  // Daily AI Digest on the home page: show the latest issue's date and top
  // headlines. The digest renderer writes latest.json each morning; until the
  // digest job switches to it, the headlines are read from the latest issue page
  // itself. If neither can be read, the static text in the page stays.
  var digestLink = document.querySelector("[data-digest-link]");
  if (digestLink && window.fetch) {
    var pageUrl = digestLink.getAttribute("href");
    var jsonUrl = pageUrl.replace(/latest(\.html)?$/, "latest.json");
    var fillDigest = function (data) {
      if (!data || !data.headlines || !data.headlines.length) return;
      var dateEl = document.querySelector("[data-digest-date]");
      var listEl = document.querySelector("[data-digest-headlines]");
      var metaEl = document.querySelector("[data-digest-meta]");
      if (dateEl && data.date_long) dateEl.textContent = data.date_long;
      if (listEl) {
        while (listEl.firstChild) listEl.removeChild(listEl.firstChild);
        data.headlines.slice(0, 3).forEach(function (headline) {
          var item = document.createElement("li");
          item.textContent = String(headline);
          listEl.appendChild(item);
        });
      }
      if (metaEl) {
        var parts = [];
        if (data.story_count) parts.push(data.story_count + (data.story_count === 1 ? " story" : " stories") + " today");
        if (data.issue_count) parts.push(data.issue_count + (data.issue_count === 1 ? " issue" : " issues") + " in the archive");
        if (parts.length) metaEl.textContent = parts.join(" \u00b7 ");
      }
    };
    var shortHeadline = function (text) {
      text = text.replace(/\s+/g, " ").trim();
      var colon = text.indexOf(":");
      if (colon > 10 && colon < 140) return text.slice(0, colon);
      return text.length > 120 ? text.slice(0, 117).replace(/\s+\S*$/, "") + "\u2026" : text;
    };
    var fromIssuePage = function () {
      return fetch(pageUrl, { cache: "no-store" })
        .then(function (response) {
          if (!response.ok) throw new Error("no digest page");
          return response.text();
        })
        .then(function (html) {
          var doc = new DOMParser().parseFromString(html, "text/html");
          var heads = Array.prototype.map.call(doc.querySelectorAll("h2"), function (h) {
            return shortHeadline(h.textContent || "");
          }).filter(function (t) { return t.length > 0; });
          var date = (doc.title.match(/[A-Z][a-z]+ \d{1,2}, \d{4}/) || [""])[0];
          return { date_long: date, headlines: heads, story_count: heads.length };
        });
    };
    fetch(jsonUrl, { cache: "no-store" })
      .then(function (response) {
        if (!response.ok) throw new Error("no digest summary");
        return response.json();
      })
      .catch(fromIssuePage)
      .then(fillDigest)
      .catch(function () { /* keep the static text */ });
  }

  // Keep the copyright year current.
  var years = document.querySelectorAll("[data-year]");
  Array.prototype.forEach.call(years, function (el) {
    el.textContent = String(new Date().getFullYear());
  });
})();
