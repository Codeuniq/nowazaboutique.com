const sliderState = {};
const API_BASE_URL = CONFIG.API_BASE_URL

/* Tab panes and item containers are keyed by the slugified category. */
function categorySlug(category) {
	return (category || "").toLowerCase().replace(/[\s-]+/g, "_");
}

/* Safe for use inside a single-quoted onclick attribute. */
function urlPart(value) {
	return encodeURIComponent(value || "").replace(/'/g, "%27");
}

/* LOAD PRODUCTS */
function load_items() {
	// Iniatial page load
	updateCartCount();
	$.ajax({
		url: `${API_BASE_URL}/api/method/frappe_ecommerce.apis.api.get_all_products`,
		type: "GET",
		dataType: "json",
		success: function (res) {
			const products = res.data || [];
			// Clear all tabs
			["abaya", "modest_wear", "ladies_formal", "cotton_salwar", "co_ord_set", "prayer_dress", "hijab", "girls"].forEach(cat => {
				const el = document.getElementById(`${cat}_items`);
				if (el) el.innerHTML = "";
			});

			products.forEach((product, index) => {
				const container = document.getElementById(`${categorySlug(product.item_category)}_items`);
				if (!container) return;

				container.insertAdjacentHTML(
					"beforeend",
					productCardTemplate(product, index)
				);
			});
		},
		error: err => console.error("API Error", err)
	});
}

/* PRODUCT CARD TEMPLATE */
function productCardTemplate(product, index) {
	const price = { aed: product.item_price, inr: product.item_price_inr };
	const item_code = product.name || "";
	const item_name = product.item_name || "";
	const details_url = `product-details.html?code=${urlPart(item_code)}&category=${urlPart(categorySlug(product.item_category))}`;

	const images = product.images?.length
		? product.images
		: ["images/item_place_holder.png"];

	const imageSlides = images.map(img => `
	<img src="${img}" class="PRimg">
  `).join("");

	return `
	<div class="col-6 col-md-4 col-lg-3 mb-4 d-flex">
		<div class="product w-100">
			<div class="carousels" data-index="${index}">
				<div class="carousel_slider">
					<div class="content_inner_slider">
						${imageSlides}
					</div>
					
					<button class="prev_button PRBTN" onclick="slidePrev(${index})">
					<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"
								fill="currentColor" class="bi bi-caret-left-fill"
								viewBox="0 0 16 16">
								<path
								d="m3.86 8.753 5.482 4.796c.646.566 1.658.106 1.658-.753V3.204a1 1 0 0 0-1.659-.753l-5.48 4.796a1 1 0 0 0 0 1.506z" />
							</svg>
					</button>
					<button class="next_button PRBTN" onclick="slideNext(${index})">
					<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"
									fill="currentColor" class="bi bi-caret-right-fill"
									viewBox="0 0 16 16">
									<path
									d="m12.14 8.753-5.482 4.796c-.646.566-1.658.106-1.658-.753V3.204a1 1 0 0 1 1.659-.753l5.48 4.796a1 1 0 0 1 0 1.506z" />
							</svg>
							</button>
				</div>
			</div>
			<div class="p-2" style="display:flex; justify-content:space-between; align-items:center;">
				<div class="pricing">
					<p class="price">
						${NowazaCurrency.priceTag(price)}
					</p>
				</div>
			</div>
			<div class="text p-2 pt-0" onclick="window.location.href='${details_url}'" style="cursor:pointer;">
				<h2 style="display:none;">${item_code}</h2>
				<h3>${item_name}</h3>
				<div class="d-flex margb">
					<div class="cat">
						<span>NOWAZA</span>
					</div>
					<div class="rating">
						<p class="text-right mb-0">
							<span class="fa fa-star starrat"></span>
							<span class="fa fa-star starrat"></span>
							<span class="fa fa-star starrat"></span>
							<span class="fa fa-star starrat"></span>
							<span class="fa fa-star starrat"></span>
						</p>
					</div>
				</div>
			</div >
		</div >
	</div >
		`;
}

/* SLIDER CONTROLS */
function slideNext(index) {
	const slider = document.querySelector(
		`.carousels[data-index="${index}"] .content_inner_slider`
	);
	if (!slider) return;

	const total = slider.children.length;
	sliderState[index] = (sliderState[index] ?? 0) + 1;

	if (sliderState[index] >= total) sliderState[index] = 0;

	slider.style.transform = `translateX(-${sliderState[index] * 100}%)`;
}

function slidePrev(index) {
	const slider = document.querySelector(
		`.carousels[data-index="${index}"] .content_inner_slider`
	);
	if (!slider) return;

	const total = slider.children.length;
	sliderState[index] = (sliderState[index] ?? 0) - 1;

	if (sliderState[index] < 0) sliderState[index] = total - 1;

	slider.style.transform = `translateX(-${sliderState[index] * 100}%)`;
}

/* IF WE ARRIVED BACK FROM product-details.html, OPEN THE TAB WE CAME FROM */
function activateCategoryFromURL() {
	const cat = new URLSearchParams(window.location.search).get("category");
	if (!cat) return;

	const tabPane = document.getElementById(cat);
	const tabLink = document.querySelector(`.nav-tabs a[href="#${cat}"]`);
	if (!tabPane || !tabLink) return;

	document.querySelectorAll(".nav-tabs .nav-link").forEach(link => link.classList.remove("active"));
	document.querySelectorAll(".tab-pane").forEach(pane => pane.classList.remove("show", "active"));

	tabLink.classList.add("active");
	tabPane.classList.add("show", "active");

	tabPane.scrollIntoView({ behavior: "smooth", block: "start" });
}

document.addEventListener("DOMContentLoaded", activateCategoryFromURL);

function order_via_whatsapp(el) {
	const product = el.closest(".product");
	if (!product) return;

	const item_code = product.querySelector("h2")?.innerText || "Item Code";
	const item_name = product.querySelector("h3")?.innerText || "Item Name";
	const qty = product.querySelector(".custom-qty-num")?.innerText || "1";
	const item_size = product.querySelector(".size-dropdown")?.value || "N/A";

	const message = encodeURIComponent(
		`I'd like to order *${item_code}* - *${item_name}* - (${item_size}) of Qty: *${qty}*.`
	);

	el.href = `https://wa.me/+971566136798?text=${message}`;
}

function getCart() {
	return JSON.parse(localStorage.getItem("cart")) || [];
}

/* Carts saved before the currency switch hold a single AED price. */
function cartItemPrices(item) {
	return { aed: item.price_aed ?? item.price, inr: item.price_inr };
}

function saveCart(cart) {
	localStorage.setItem("cart", JSON.stringify(cart));
}

function open_cart_popup() {
	renderCart();
	document.getElementById("cartModal").style.display = "flex";
}

function closeCart() {
	document.getElementById("cartModal").style.display = "none";
}

function renderCart() {
	const cart = getCart();
	const container = document.querySelector(".cart-items");
	const totalEl = document.querySelector(".cart-footer .total strong");
	const checkoutBtn = document.getElementById("checkout");

	container.innerHTML = "";
	let total = 0;
	let whatsappText = "I'd like to place an order:%0A";

	// One currency for the whole cart, so the total never mixes two.
	const currency = NowazaCurrency.common(cart.map(cartItemPrices));

	if (!cart.length) {
		container.innerHTML = "<p style='text-align:center'>Cart is empty</p>";
		totalEl.innerHTML = NowazaCurrency.symbol(currency, 12) + "0.00";
		checkoutBtn.style.pointerEvents = "none";  // ← disable
		checkoutBtn.style.opacity = "0.4";          // ← dim it
		return;
	}
	// Re-enable when cart has items
	checkoutBtn.style.pointerEvents = "auto";
	checkoutBtn.style.opacity = "1";

	cart.forEach((item, index) => {
		const prices = cartItemPrices(item);
		const item_total = NowazaCurrency.amount(prices, currency) * item.qty;
		total += item_total;

		whatsappText += `*${item.id}* - *${item.name}* ( *${item.size}* ) x ${item.qty} - ${item_total.toFixed(2)} ${currency} %0A`;

		container.innerHTML += `
		<div class="cart-item">
			<div class="cart-gallery">
				<img src="${item.image}" class="main-img">
			</div>

			<div class="item-info">
				<h4>${item.name}</h4>
				<h5 style="color: #000;">Size : ${item.size}</h5>
				<div class="price-qty">
					<p class="price">
						${NowazaCurrency.priceTag(prices, { height: 15, currency: currency })}
					</p>

					<div class="qty modern-qty">
						<button onclick="updateQty(${index}, -1)">-</button>
						<span class="qty-num">${item.qty}</span>
						<button onclick="updateQty(${index}, 1)">+</button>
					</div>
				</div>
			</div>

		  <span class="remove" onclick="removeItem(${index})">&times;</span>
		</div>
	  `;
	});

	whatsappText += `%0ATotal: ${total.toFixed(2)} ${currency}`;

	totalEl.innerHTML = NowazaCurrency.symbol(currency, 12) + total.toFixed(2);

	document.getElementById("checkout").href = `https://wa.me/+971566136798?text=${whatsappText}`;
}

function updateQty(index, change) {
	let cart = getCart();
	cart[index].qty += change;

	if (cart[index].qty <= 0) {
		cart.splice(index, 1);
	}

	saveCart(cart);
	updateCartCount();
	renderCart();
}

function removeItem(index) {
	let cart = getCart();
	cart.splice(index, 1);
	saveCart(cart);
	updateCartCount();
	renderCart();
}

function updateCartCount() {
	const cart = JSON.parse(localStorage.getItem("cart")) || [];
	const cartCountEl = document.getElementById("cartCount");

	const totalQty = cart.length;

	if (totalQty > 0) {
		cartCountEl.textContent = totalQty;
		cartCountEl.style.display = "flex";
	} else {
		cartCountEl.style.display = "none";
	}
}

/* Redraw the cart when the shopper switches currency. */
document.addEventListener("currencyChanged", function () {
	if (document.getElementById("cartModal")?.style.display === "flex") renderCart();
});
