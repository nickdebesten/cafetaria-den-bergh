/*
 * Bouwt het menu op uit menu.json.
 * menu.json wordt beheerd via de admin-app; pas prijzen dus daar aan, niet hier.
 *
 * Gebruik in de HTML:
 *   <div id="menu-root"></div>                     -> volledig menu (alle categorieen)
 *   <div data-menu-sections="friet"></div>          -> alleen de secties van een categorie
 *   <ul id="menu-nav">...</ul>                     -> navigatie-items worden hier aan toegevoegd
 */
(function () {
  "use strict";

  var esc = function (s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  };

  var formatPrice = function (p) {
    return "€" + Number(p).toFixed(2).replace(".", ",") + "*";
  };

  var visible = function (x) {
    return x && !x.hidden;
  };

  function renderRow(row) {
    var items = (row.items || []).filter(visible);
    if (!items.length) return "";
    var html = '<div class="menu-item">';
    items.forEach(function (item) {
      html +=
        '<div class="menu-item-name"> ' + esc(item.name) + "</div>" +
        '<div class="menu-item-price"> ' + formatPrice(item.price) + " </div>";
    });
    if (row.description) {
      html += '<div class="menu-item-description">' + esc(row.description) + "</div>";
    }
    return html + "</div>";
  }

  function renderSection(section) {
    var rows = (section.rows || []).map(renderRow).join("");
    if (!rows) return "";
    return (
      '<div class="col-xs-12 col-sm-' + (section.wide ? 12 : 6) + '">' +
      '<div class="menu-section">' +
      (section.title ? '<h2 class="menu-section-title">' + esc(section.title) + "</h2><hr>" : "") +
      rows +
      "</div></div>"
    );
  }

  function renderSections(category) {
    return (category.sections || []).filter(visible).map(renderSection).join("");
  }

  function renderCategory(category, disclaimer) {
    var header = category.image
      ? '<div class="section-title text-center center" id="' + esc(category.id) + '"' +
        " style=\"background-image: url('" + esc(encodeURI(category.image)) + "');\">" +
        '<div class="overlay"><h2>' + esc(category.title) + "</h2><hr>" +
        (category.subtitle ? "<p>" + esc(category.subtitle) + "</p>" : "") +
        "</div></div>"
      : '<div class="section-textt text-center center" id="' + esc(category.id) + '"><div class="overlay"></div></div>';

    var callout = category.callout
      ? "<h1>" + esc(category.callout.text) + ' <a href="' + esc(category.callout.url) +
        '" target="_blank" rel="noopener">' + esc(category.callout.linkText) + "</a></h1>"
      : "";

    return (
      '<div id="restaurant-menu">' + header +
      '<div class="container"><div class="row">' + renderSections(category) + "</div>" +
      '<div class="section-textt text-center center"><div class="overlay"><br>' +
      (disclaimer ? "<p>" + esc(disclaimer) + "</p>" : "") + callout +
      "</div></div></div></div>"
    );
  }

  function scrollTo(hash) {
    var $ = window.jQuery;
    var target = hash && document.getElementById(hash.slice(1));
    if (!target) return;
    if ($) $("html,body").animate({ scrollTop: $(target).offset().top - 40 }, 900);
    else target.scrollIntoView({ behavior: "smooth" });
  }

  function render(data) {
    var categories = (data.categories || []).filter(visible);

    var root = document.getElementById("menu-root");
    if (root) {
      root.innerHTML = categories.map(function (c) { return renderCategory(c, data.disclaimer); }).join("");
    }

    document.querySelectorAll("[data-menu-sections]").forEach(function (el) {
      var cat = categories.filter(function (c) { return c.id === el.getAttribute("data-menu-sections"); })[0];
      el.innerHTML = cat ? renderSections(cat) : "";
    });

    var nav = document.getElementById("menu-nav");
    if (nav) {
      categories.filter(function (c) { return c.nav; }).forEach(function (c) {
        var li = document.createElement("li");
        li.innerHTML = '<a href="#' + esc(c.id) + '" class="page-scroll">' + esc(c.nav) + "</a>";
        li.firstChild.addEventListener("click", function (e) {
          e.preventDefault();
          scrollTo(this.hash);
          if (window.jQuery && window.jQuery(".navbar-toggle").is(":visible")) {
            window.jQuery(".navbar-collapse").collapse("hide");
          }
        });
        nav.appendChild(li);
      });
    }

    if (window.jQuery && window.jQuery.fn.scrollspy) {
      window.jQuery("body").scrollspy("refresh");
    }
    if (location.hash) scrollTo(location.hash);
  }

  function showError(err) {
    if (window.console) console.error("menu.json kon niet geladen worden:", err);
    if (location.protocol === "file:") {
      console.warn(
        "De pagina is als los bestand geopend (file://). Browsers blokkeren dan het laden van menu.json. " +
          "Open de site via een webserver, bijv. `npx serve` in deze map, of bekijk hem op GitHub Pages."
      );
    }
    var msg =
      '<div class="container text-center" style="padding:60px 0">' +
      "<h3>Het menu kon niet geladen worden.</h3>" +
      "<p>Probeer het later opnieuw of bel ons op 0162 315 115.</p></div>";
    var root = document.getElementById("menu-root");
    if (root) root.innerHTML = msg;
    document.querySelectorAll("[data-menu-sections]").forEach(function (el) { el.innerHTML = msg; });
  }

  // no-cache: de browser controleert altijd of er een nieuwe versie is (prijzen direct actueel)
  fetch("menu.json", { cache: "no-cache" })
    .then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    })
    .then(render)
    .catch(showError);
})();
