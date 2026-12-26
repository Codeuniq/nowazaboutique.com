/* =======================================================
   NOWAZA CURRENCY
   Single source of truth for the selected currency, the
   price markup and the currency dropdown in the header.

   Prices come from the backend in both currencies:
   AED -> item_price / product_price / offer_price
   INR -> item_price_inr / product_price_inr / offer_price_inr

   Nothing is converted in the browser. When a product has
   no INR price the AED price is shown instead.
   ======================================================= */

const NowazaCurrency = (function () {

	const STORAGE_KEY = "nowazaCurrency";
	const DEFAULT_CURRENCY = "AED";
	const SUPPORTED = ["AED", "INR"];

	/* ---------- selected currency ---------- */

	function get() {
		const saved = localStorage.getItem(STORAGE_KEY);
		return SUPPORTED.includes(saved) ? saved : DEFAULT_CURRENCY;
	}

	function set(currency) {
		if (!SUPPORTED.includes(currency) || currency === get()) return;

		localStorage.setItem(STORAGE_KEY, currency);
		document.dispatchEvent(
			new CustomEvent("currencyChanged", { detail: { currency: currency } })
		);
	}

	/* ---------- amounts ---------- */

	function toNumber(value) {
		const number = Number(String(value ?? "").replace(/[^\d.-]/g, ""));
		return isNaN(number) ? 0 : number;
	}

	/*
		True when showing these prices in INR cannot misrepresent
		an AED figure: either there is a real INR price, or there
		is no price at all. A zero carries no currency, so it
		follows the selection and the switch stays visibly live.
	*/
	function inrIsSafe(prices) {
		return toNumber(prices.inr) > 0 || toNumber(prices.aed) <= 0;
	}

	/*
		Returns the amount and the currency actually shown.
		Falls back to AED when the INR price is missing, so an
		AED figure is never shown under a rupee sign.
		Pass `wanted` to force a currency - see common().
	*/
	function resolve(prices, wanted) {
		if ((wanted || get()) === "INR" && inrIsSafe(prices)) {
			return { amount: toNumber(prices.inr), currency: "INR" };
		}
		return { amount: toNumber(prices.aed), currency: "AED" };
	}

	/*
		The one currency a group of prices can all be shown in.
		A cart total must not mix currencies, so a single item
		that would misrepresent its AED price puts the whole
		group back in AED - same rule as resolve().
	*/
	function common(pricesList) {
		return pricesList.every(inrIsSafe) ? get() : "AED";
	}

	function amount(prices, wanted) {
		return resolve(prices, wanted).amount;
	}

	/* ---------- markup ---------- */

	function symbol(currency, height) {
		const size = height || 12;

		if (currency === "INR") {
			return `<span class="currency-symbol" style="font-size:${size + 2}px;padding-right:2px;">&#8377;</span>`;
		}
		return `<img src="images/aed.webp" class="currency-symbol" alt="AED" style="height:${size}px;width:auto;margin-top:-2px;padding-right:2px;" />`;
	}

	/*
		options: height (symbol size in px), position ("before" | "after"),
		currency (force a currency instead of the selected one)
	*/
	function format(prices, options) {
		const settings = options || {};
		const resolved = resolve(prices, settings.currency);
		const value = resolved.amount.toFixed(2);
		const mark = symbol(resolved.currency, settings.height);

		return settings.position === "after"
			? `${value} ${mark}`
			: `${mark}${value}`;
	}

	/*
		Markup for a price that must re-render on a currency change.
		Pair it with refresh(), which rewrites every such node.
	*/
	function priceTag(prices, options) {
		const settings = options || {};
		const classes = settings.className ? ` ${settings.className}` : "";

		return `<span class="price-value${classes}" data-price`
			+ ` data-aed="${toNumber(prices.aed)}"`
			+ ` data-inr="${toNumber(prices.inr)}"`
			+ ` data-height="${settings.height || 12}"`
			+ ` data-position="${settings.position || "before"}"`
			+ (settings.currency ? ` data-currency="${settings.currency}"` : "")
			+ `>${format(prices, settings)}</span>`;
	}

	/* Rewrites every [data-price] node under root in the current currency. */
	function refresh(root) {
		const scope = root || document;

		scope.querySelectorAll("[data-price]").forEach(function (node) {
			node.innerHTML = format(
				{ aed: node.dataset.aed, inr: node.dataset.inr },
				{
					height: Number(node.dataset.height) || 12,
					position: node.dataset.position,
					currency: node.dataset.currency
				}
			);
		});
	}

	/* Currency code for plain text - WhatsApp messages, alt text. */
	function label(prices, wanted) {
		return prices ? resolve(prices, wanted).currency : get();
	}

	/* ---------- header dropdown ---------- */

	function initDropdown() {
		const dropdown = document.getElementById("currencyDropdown");
		if (!dropdown) return;

		const toggle = dropdown.querySelector("#currencyToggle");
		const flag = dropdown.querySelector("#currencyFlag");
		const code = dropdown.querySelector("#currencyCode");
		const options = dropdown.querySelectorAll(".currency-option");

		function paint(currency) {
			options.forEach(function (option) {
				const selected = option.dataset.code === currency;
				option.classList.toggle("active", selected);

				if (selected) {
					if (flag) {
						flag.src = option.dataset.flag;
						flag.alt = currency + " Flag";
					}
					if (code) code.textContent = currency;
				}
			});
		}

		if (toggle) {
			toggle.addEventListener("click", function (e) {
				e.stopPropagation();
				dropdown.classList.toggle("open");
			});
		}

		options.forEach(function (option) {
			option.addEventListener("click", function () {
				dropdown.classList.remove("open");
				set(this.dataset.code);
				paint(get());
			});
		});

		document.addEventListener("click", function (e) {
			if (!dropdown.contains(e.target)) dropdown.classList.remove("open");
		});

		paint(get());
	}

	document.addEventListener("DOMContentLoaded", function () {
		initDropdown();
		refresh();
	});

	/* Re-render prices already on the page whenever the currency changes. */
	document.addEventListener("currencyChanged", function () {
		refresh();
	});

	return { get, set, common, amount, format, priceTag, refresh, label, symbol };

})();
