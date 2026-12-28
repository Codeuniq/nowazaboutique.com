
/* =======================================================
   NOWAZA CHECKOUT
   Captures the shipping address before handing the order
   to WhatsApp.
   ======================================================= */

const NowazaCheckout = (function () {

    const WHATSAPP_NUMBER = "971566136798";
    const STORAGE_KEY = "customerDetails";

    /* ---------- FORM FIELDS ---------- */

    const FIELDS = {
        country: "custCountry",
        firstName: "custFirstName",
        lastName: "custLastName",
        address: "custAddress",
        apartment: "custApartment",
        emirate: "custEmirate",
        post: "custPost",
        city: "custCity",
        mobile: "custMobile",
        referral: "referralCode"
    };

    const REQUIRED = [
        "country",
        "firstName",
        "address",
        "city",
        "mobile"
    ];

    /* ---------- CART ---------- */

    function getCart() {
        return JSON.parse(localStorage.getItem("cart")) || [];
    }

    /* Carts saved before the currency switch hold a single AED price. */
    function itemPrices(item) {
        return {
            aed: item.price_aed ?? item.price,
            inr: item.price_inr
        };
    }

    /* ---------- FORM ---------- */

    function read() {

        const values = {};

        Object.entries(FIELDS).forEach(function ([key, id]) {

            values[key] = (
                document.getElementById(id)?.value || ""
            ).trim();

        });

        return values;
    }

    function fill(saved) {

        Object.entries(FIELDS).forEach(function ([key, id]) {

            const field = document.getElementById(id);

            if (field && saved[key]) {
                field.value = saved[key];
            }

        });

    }

    /* ---------- EMIRATE FIELD ---------- */

    function syncEmirateField() {

        const wrap = document.getElementById("custEmirateWrap");

        if (!wrap) return;

        const country =
            document.getElementById("custCountry")?.value;

        const show =
            !country || country === "United Arab Emirates";

        wrap.style.display = show ? "" : "none";

        if (!show) {
            document.getElementById("custEmirate").value = "";
        }

    }

    /* ---------- POPUP ---------- */

    function open() {

        const popup = document.getElementById("customerPopup");

        if (!popup) return;

        if (!getCart().length) {

            toast("Your cart is empty", "error");

            return;
        }

        let saved = {};

        try {

            saved = JSON.parse(
                localStorage.getItem(STORAGE_KEY) || "{}"
            );

        } catch (e) {

            saved = {};

        }

        if (Object.keys(saved).length) {

            fill(saved);

            document.getElementById("saveInfo").checked = true;

        }

        syncEmirateField();

        popup.classList.add("open");

        document.getElementById(FIELDS.firstName)?.focus();

    }

    function close() {

        document.getElementById("customerPopup")
            ?.classList.remove("open");

    }

    /* ---------- ORDER MESSAGE ---------- */

    function orderMessage(customer) {

        const cart = getCart();

        // One currency for the whole order.
        const currency = NowazaCurrency.common(
            cart.map(itemPrices)
        );

        let total = 0;

        let text = "I'd like to place an order:\n\n*Order Summary*\n";

        cart.forEach(function (item) {

            const line =
                NowazaCurrency.amount(itemPrices(item), currency) *
                item.qty;

            total += line;

            text += `*${item.id}* - *${item.name}* (Size: ${item.size}) x ${item.qty}`
                + ` - ${line.toFixed(2)} ${currency}\n`;

        });

        text += `\nTotal: ${total.toFixed(2)} ${currency}\n`;

        text += `\n--------------------\n`;

        text += `\n*Customer Information*\n\n`;

        text += `Name: ${customer.firstName} ${customer.lastName}`.trim() + "\n";

        text += `Mobile: ${customer.mobile}\n`;

        text += `\n*Delivery Address*\n\n`;

        text += `Address: ${customer.address}\n`;

        if (customer.apartment) {
            text += `Apartment: ${customer.apartment}\n`;
        }

        text += `City: ${customer.city}\n`;

        if (customer.emirate) {
            text += `Emirate: ${customer.emirate}\n`;
        }

        if (customer.post) {
            text += `Post Code: ${customer.post}\n`;
        }

        text += `Country: ${customer.country}\n`;

        // ---------- REFERRAL CODE ----------
        // Only send referral code when customer enters it.

        if (customer.referral) {

            text += `Referral Code: ${customer.referral}\n`;

        }

        return text;

    }

    /* ---------- SUBMIT ---------- */

    function submit() {

        const customer = read();

        const missing = REQUIRED.filter(function (key) {

            return !customer[key];

        });

        if (missing.length) {

            toast("Please fill the required fields", "error");

            document.getElementById(FIELDS[missing[0]])?.focus();

            return;

        }

        if (customer.mobile.replace(/\D/g, "").length < 7) {

            toast("Please enter a valid phone number", "error");

            document.getElementById(FIELDS.mobile).focus();

            return;

        }

        /* ---------- SAVE CUSTOMER INFORMATION ---------- */

        if (document.getElementById("saveInfo").checked) {

            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(customer)
            );

        } else {

            localStorage.removeItem(STORAGE_KEY);

        }

        /* ---------- WHATSAPP ---------- */

        const url =
            `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                orderMessage(customer)
            )}`;

        close();

        window.open(url, "_blank");

    }

    /* ---------- TOAST ---------- */

    function toast(message, type) {

        document.querySelector(".toast-msg")?.remove();

        const el = document.createElement("div");

        el.className = `toast-msg toast-${type || "success"}`;

        el.textContent = message;

        document.body.appendChild(el);

        setTimeout(function () {

            el.classList.add("show");

        }, 50);

        setTimeout(function () {

            el.classList.remove("show");

            setTimeout(function () {

                el.remove();

            }, 300);

        }, 3000);

    }

    /* ---------- WIRING ---------- */

    document.addEventListener("DOMContentLoaded", function () {

        const checkout = document.getElementById("checkout");

        if (checkout) {

            checkout.addEventListener("click", function (e) {

                e.preventDefault();

                open();

            });

        }

        document.getElementById("custCountry")
            ?.addEventListener("change", syncEmirateField);

        // Close on backdrop, never on the box itself.

        document.getElementById("customerPopup")
            ?.addEventListener("click", function (e) {

                if (e.target === this) close();

            });

        document.addEventListener("keydown", function (e) {

            if (e.key === "Escape") close();

        });

    });

    return {
        open,
        close,
        submit,
        toast
    };

})();
