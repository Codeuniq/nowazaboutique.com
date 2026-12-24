const API_BASE_URL = CONFIG.API_BASE_URL;
const code = new URLSearchParams(window.location.search).get('code');
const sliderState = {};

// These are initialized AFTER the template is injected
let img = null;
let zoom = null;
let quantity = 1;

function load_item_details() {
	updateCartCount();

	$.ajax({
		url: `${API_BASE_URL}/api/method/frappe_ecommerce.apis.api.get_product_details?product_id=${code}`,
		type: "GET",
		dataType: "json",
		success: function (res) {
			const product_data = res.data || {};
			const similar_items = product_data.similar_items || [];
			const container = document.getElementById('product-page');
			if (!container) return;

			container.insertAdjacentHTML("beforeend", productDetailsTemplate(product_data));
			similar_items.forEach((product, index) => {
				const similar_items_container = document.getElementById('items-container');
				if (!similar_items_container) return;

				similar_items_container.insertAdjacentHTML(
					"beforeend",
					productCardTemplate(product, index)
				);
			});

			// Select elements AFTER HTML is injected
			img = document.getElementById('mainImage');
			zoom = document.getElementById('zoomView');

			// Init zoom and quantity buttons AFTER elements exist
			initZoom();
			initQtyButtons();
		},
		error: err => console.error("API Error", err)
	});
}

/* =======================
   QUANTITY FUNCTIONALITY
   ======================= */

function initQtyButtons() {
	const qtyInput = document.querySelector(".qty-input");
	const btnPlus = document.querySelector(".qty-btn.plus");
	const btnMinus = document.querySelector(".qty-btn.minus");

	if (!qtyInput || !btnPlus || !btnMinus) return;

	btnPlus.addEventListener("click", () => {
		qtyInput.value = parseInt(qtyInput.value) + 1;
	});

	btnMinus.addEventListener("click", () => {
		if (parseInt(qtyInput.value) > 1) {
			qtyInput.value = parseInt(qtyInput.value) - 1;
		}
	});
}

/* =======================
   IMAGE ZOOM FUNCTIONALITY
   ======================= */

function initZoom() {
	if (!img || !zoom) return;

	setZoom();

	img.addEventListener("mousemove", function (e) {
		zoom.style.display = "block";
		const rect = img.getBoundingClientRect();
		const x = ((e.clientX - rect.left) / rect.width) * 100;
		const y = ((e.clientY - rect.top) / rect.height) * 100;
		zoom.style.backgroundPosition = x + "% " + y + "%";
	});

	img.addEventListener("mouseleave", function () {
		zoom.style.display = "none";
	});
}

function setZoom() {
	if (!img || !zoom) return;
	zoom.style.backgroundImage = `url(${img.src})`;
}

// Change main image when clicking thumbnail
function changeImage(el) {
	if (!img) return;
	img.src = el.src;
	setZoom();
}

function showPrevImage() {
	const thumbs = document.querySelectorAll(".product-thumbs img");
	let currentIndex = Array.from(thumbs).findIndex(t => t.src === img.src);
	let prevIndex = currentIndex > 0 ? currentIndex - 1 : thumbs.length - 1;
	changeImage(thumbs[prevIndex]);
}

function showNextImage() {
	const thumbs = document.querySelectorAll(".product-thumbs img");
	let currentIndex = Array.from(thumbs).findIndex(t => t.src === img.src);
	let nextIndex = currentIndex < thumbs.length - 1 ? currentIndex + 1 : 0;
	changeImage(thumbs[nextIndex]);
}

/* =======================
   SIZE SELECTION
   ======================= */

let selectedSize = "N/A";

function selectSize(el, size) {
	document.querySelectorAll(".size-circle").forEach(s => s.classList.remove("active"));
	el.classList.add("active");
	selectedSize = size;
	document.getElementById("selectedSize").value = size;

	// Enable the button once a size is picked
	document.getElementById("addToCartBtn").disabled = false;
}

/* =======================
   CART FUNCTIONALITY
   ======================= */

function getCart() {
	return JSON.parse(localStorage.getItem("cart")) || [];
}

function saveCart(cart) {
	localStorage.setItem("cart", JSON.stringify(cart));
}

function add_to_cart(el) {
	const product = el.closest(".product-infos");
	if (!product) return;

	const item_code = product.querySelector("[data-item-code]")?.innerText || "Item Code";
	const item_name = product.querySelector(".product-title")?.innerText || "Item Name";
	const qty_str = document.getElementById("qty-input")?.innerText?.trim() || "1";
	const item_price = product.querySelector(".price")?.innerText?.trim() || "0.00";
	const item_size = document.getElementById("selectedSize")?.value || "N/A";
	const firstThumb = document.querySelector(".product-thumbs img");
	const item_image = firstThumb ? firstThumb.src : "";
	const qty = qty_str.replace(/\D/g, "") || "1";

	let cart = getCart();

	const item_data = {
		id: item_code,
		name: item_name,
		price: Number(item_price.replace(/[^\d.]/g, "")),
		image: item_image,
		qty: Number(qty),
		size: item_size
	};
	const existing = cart.find(item => item.id === item_data.id && item.size === item_data.size);
	if (existing) {
		existing.qty += Number(qty);
	} else {
		cart.push(item_data);
	}
	showToast("Product added to cart", "success");
	saveCart(cart);
	updateCartCount();
}

window.showToast = function (message, type = "success") {

  // remove old toast
  const old = document.querySelector(".modern-toast");
  if (old) old.remove();

  // styles (inject once)
  if (!document.getElementById("toast-style")) {
    const style = document.createElement("style");
    style.id = "toast-style";
    style.innerHTML = `
      .modern-toast {
        position: fixed;
        bottom: 30px;
        right: 30px;
        min-width: 260px;
        max-width: 320px;
        padding: 14px 16px;
        border-radius: 14px;
        color: #fff;
        font-family: Arial, sans-serif;
        box-shadow: 0 15px 35px rgba(0,0,0,0.25);
        display: flex;
        gap: 12px;
        align-items: center;
        overflow: hidden;

        transform: translateY(30px) scale(0.9);
        opacity: 0;
        transition: all 0.35s cubic-bezier(0.25, 1, 0.5, 1);
        z-index: 999999;
      }

      .modern-toast.show {
        transform: translateY(0) scale(1);
        opacity: 1;
      }

      .modern-toast.hide {
        transform: translateY(30px) scale(0.9);
        opacity: 0;
      }

      .modern-toast .icon {
        font-size: 20px;
      }

      .modern-toast .text {
        flex: 1;
        font-size: 14px;
        font-weight: 500;
      }

      .modern-toast .bar {
        position: absolute;
        bottom: 0;
        left: 0;
        height: 3px;
        width: 100%;
        background: rgba(255,255,255,0.25);
      }

      .modern-toast .bar::after {
        content: "";
        position: absolute;
        left: 0;
        top: 0;
        height: 100%;
        width: 100%;
        background: #fff;
        animation: progress 3s linear forwards;
      }

      @keyframes progress {
        from { width: 100%; }
        to { width: 0%; }
      }

      /* Types */
      .success { background: linear-gradient(135deg, #00c853, #64dd17); }
      .error { background: linear-gradient(135deg, #d50000, #ff5252); }
      .info { background: linear-gradient(135deg, #2962ff, #448aff); }
    `;
    document.head.appendChild(style);
  }

  // icon
  let icon = "✅";
  if (type === "error") icon = "❌";
  if (type === "info") icon = "ℹ️";

  // create toast
  const toast = document.createElement("div");
  toast.className = `modern-toast ${type}`;

  toast.innerHTML = `
    <div class="icon">${icon}</div>
    <div class="text">${message}</div>
    <div class="bar"></div>
  `;

  document.body.appendChild(toast);

  // show animation
  setTimeout(() => toast.classList.add("show"), 50);

  // hide after 3 sec
  setTimeout(() => {
    toast.classList.add("hide");
    setTimeout(() => toast.remove(), 350);
  }, 3000);
};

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

	if (!cart.length) {
		container.innerHTML = "<p style='text-align:center'>Cart is empty</p>";
		totalEl.innerHTML = "0.00";
		checkoutBtn.style.pointerEvents = "none";  // ← disable
		checkoutBtn.style.opacity = "0.4";          // ← dim it
		return;
	}
	// Re-enable when cart has items
	checkoutBtn.style.pointerEvents = "auto";
	checkoutBtn.style.opacity = "1";

	let html = "";
	cart.forEach((item, index) => {
		let item_total = item.price * item.qty;
		total += item_total;

		whatsappText += `*${item.id}* - *${item.name}* ( *${item.size}* ) x ${item.qty} - ${item_total.toFixed(2)} AED %0A`;

		html += `
			<div class="cart-item">
				<div class="cart-gallery">
					<img src="${item.image}" class="main-img">
				</div>
				<div class="item-info">
					<h4>${item.name}</h4>
					<h5 style="color: #000;">Size : ${item.size}</h5>
					<div class="price-qty">
						<p class="price">
							<img src="images/aed.webp" style="height:15px;margin-top:-4px;padding-right:2px;">
							<span>${item.price.toFixed(2)}</span>
						</p>
						<div class="qty modern-qty">
							<button onclick="updateQty('${item.id}', '${item.size}', -1)">-</button>
							<span class="qty-num">${item.qty}</span>
							<button onclick="updateQty('${item.id}', '${item.size}', 1)">+</button>
						</div>
					</div>
				</div>
				<span class="remove" onclick="removeItem(${index})">&times;</span>
			</div>
		`;
	});
	container.innerHTML = html;

	whatsappText += `%0ATotal: ${total.toFixed(2)} AED`;

	totalEl.innerHTML = `
		<img src="images/aed.webp" style="height:12px;margin-top:-4px;padding-right:2px;">
		${total.toFixed(2)}
	`;

	document.getElementById("checkout").href = `https://wa.me/+971566136798?text=${whatsappText}`;
}

function updateQty(id, size, change) {
	let cart = getCart();
	const item = cart.find(i => i.id === id && i.size === size);
	if (!item) return;
	item.qty += change;
	if (item.qty <= 0) cart = cart.filter(i => !(i.id === id && i.size === size));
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

/* =======================
   PRODUCT TEMPLATE
   ======================= */

function productDetailsTemplate(product) {
	const price = product.item_price || "0.00";
	const item_code = product.name || "";
	const item_name = product.item_name || "";
	const description = product.item_description || "No description available.";

	// Fix: wrap size value in quotes so it works for any string value
	const sizeOptions = product.sizes?.length
		? product.sizes.map(size => `
		<div class="size-circle ${size.qty === 0 ? 'disabled' : ''}"
			 onclick="selectSize(this, '${size.size}')">
		  ${size.size}
		</div>
	  `).join("")
		: '<span>No sizes available</span>';
	const images = product.images?.length
		? product.images
		: ["images/item_place_holder.png"];

	const thumbnails = images.map(imgSrc => `
		<img src="${imgSrc}" onclick="changeImage(this)">
	`).join("");

	const firstImage = images[0];

	return `
		<!-- PRODUCT IMAGES -->
		<div class="col-lg-6">
			<div class="product-gallery">
				<div class="product-thumbs">
					${thumbnails}
				</div>
				<div class="product-main-image">
					<img id="mainImage" src="${firstImage}">
				</div>
				<div class="zoom-view" id="zoomView"></div>
			</div>
		</div>

		<!-- PRODUCT INFO -->
		<div class="col-lg-6 product-infos">
			<h2 data-item-code style="display:none;">${item_code}</h2>
			<h2 class="product-title">${item_name}</h2>

			<div class="details-title">DETAILS</div>
			<p class="desc">${description}</p>

			<p class="choose">Choose Size</p>
			<div class="sizes">${sizeOptions}</div>

			<input type="hidden" id="selectedSize" name="size" value="">

			<div class="buy-row">
				<div class="qty">
					<button onclick="changeQty(-1)">-</button>
					<span id="qty-input">1</span>
					<button onclick="changeQty(1)">+</button>
				</div>
			</div>
			<div class="buy-row">
				<button class="add-cart-btn" onclick="add_to_cart(this);" id="addToCartBtn" disabled>Add to Cart</button>
			</div>
			<div class="price">${price} <img src="images/aed.webp" style="height:17px; margin-left:5px; padding-right:2px;"/></div>
			<p class="tax">Taxes are included.</p>
		</div>
	`;
}

function changeQty(val) {
	quantity += val;
	if (quantity < 1) quantity = 1;
	document.getElementById("qty-input").innerText = quantity;
}

/* PRODUCT CARD TEMPLATE */
function productCardTemplate(product, index) {
	const price = product.item_price || "0.00";
	const item_code = product.name || "";
	const item_name = product.item_name || "";

	const images = product.images?.length
		? product.images
		: ["images/item_place_holder.png"];

	const imageSlides = images.map(img => `
	<img src="${img}" class="PRimg">
  `).join("");

	return `
	<div class="col-6 col-md-4 col-lg-2 mb-4 d-flex">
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
						<span>
							<img src="images/aed.webp" style="height:12px; margin-top:-2px; padding-right:2px;" />
							${price}
						</span>
					</p>
				</div>
			</div>
			<div class="text p-2 pt-0" onclick="window.location.href='product-details.html?code=${item_code}'" style="cursor:pointer;">
				<h2 style="display:none;">${item_code}</h2>
				<h3>${item_name}</h3>
				<div class="d-flex margb">
					<div class="cat">
						<span>Palmera</span>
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
		`;
}

//PRODUCT IMAGE CAROSUSEL
window.addEventListener("load", function () {

	document.querySelectorAll(".carousels").forEach(carousel => {

		const slider = carousel.querySelector(".content_inner_slider");
		const images = carousel.querySelectorAll(".PRimg");
		const prevBtn = carousel.querySelector(".prev_button");
		const nextBtn = carousel.querySelector(".next_button");
		const dots = carousel.querySelectorAll(".dot");

		let index = 0;
		const total = images.length;

		function updateSlider() {
			slider.style.transform = `translateX(-${index * 100}%)`;

			dots.forEach(dot => dot.classList.remove("active"));
			if (dots[index]) dots[index].classList.add("active");
		}

		nextBtn.addEventListener("click", () => {
			index = (index + 1) % total;
			updateSlider();
		});

		prevBtn.addEventListener("click", () => {
			index = (index - 1 + total) % total;
			updateSlider();
		});

		dots.forEach((dot, i) => {
			dot.addEventListener("click", () => {
				index = i;
				updateSlider();
			});
		});

		updateSlider();
	});

});


/* SLIDER CONTROLS */
function slideNext(index) {
	const slider = document.querySelector(
		`.carousels[data-index="${index}"] .content_inner_slider`
	);
	if (!slider) return;

	const total = slider.children.length;
	sliderState[index] = (sliderState[index] || 0) + 1;

	if (sliderState[index] >= total) sliderState[index] = 0;

	slider.style.transform = `translateX(-${sliderState[index] * 100}%)`;
}

function slidePrev(index) {
	const slider = document.querySelector(
		`.carousels[data-index="${index}"] .content_inner_slider`
	);
	if (!slider) return;

	const total = slider.children.length;
	sliderState[index] = (sliderState[index] || 0) - 1;

	if (sliderState[index] < 0) sliderState[index] = total - 1;

	slider.style.transform = `translateX(-${sliderState[index] * 100}%)`;
}

document.addEventListener("DOMContentLoaded", function () {

    const dropdown = document.getElementById("currencyDropdown");
    const toggle = document.getElementById("currencyToggle");
    const flag = document.getElementById("currencyFlag");
    const code = document.getElementById("currencyCode");
    const options = dropdown.querySelectorAll(".currency-option");

    toggle.addEventListener("click", function (e) {
        e.stopPropagation();
        dropdown.classList.toggle("open");
    });

    options.forEach(function (option) {

        option.addEventListener("click", function () {

            const selectedCode = this.dataset.code;
            const selectedFlag = this.dataset.flag;

            flag.src = selectedFlag;
            flag.alt = selectedCode;
            code.textContent = selectedCode;

            options.forEach(item => item.classList.remove("active"));
            this.classList.add("active");

            dropdown.classList.remove("open");

            localStorage.setItem("nowazaCurrency", selectedCode);

            document.dispatchEvent(
                new CustomEvent("currencyChanged", {
                    detail: { currency: selectedCode }
                })
            );
        });

    });

    // Restore saved currency
    const savedCurrency = localStorage.getItem("nowazaCurrency");

    if (savedCurrency) {
        const savedOption = dropdown.querySelector(
            '[data-code="' + savedCurrency + '"]'
        );

        if (savedOption) savedOption.click();
    }

    // Close dropdown on outside click
    document.addEventListener("click", function (e) {
        if (!dropdown.contains(e.target)) {
            dropdown.classList.remove("open");
        }
    });

});
