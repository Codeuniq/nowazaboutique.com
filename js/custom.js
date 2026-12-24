(function () {
	'use strict';
	var tinyslider = function () {
		var el = document.querySelectorAll('.testimonial-slider');

		if (el.length > 0) {
			var slider = tns({
				container: '.testimonial-slider',
				items: 1,
				axis: "horizontal",
				controlsContainer: "#testimonial-nav",
				swipeAngle: false,
				speed: 700,
				nav: true,
				controls: true,
				autoplay: true,
				autoplayHoverPause: true,
				autoplayTimeout: 3500,
				autoplayButtonOutput: false
			});
		}
	};
	tinyslider();
	var sitePlusMinus = function () {

		var value,
			quantity = document.getElementsByClassName('quantity-container');

		function createBindings(quantityContainer) {
			var quantityAmount = quantityContainer.getElementsByClassName('quantity-amount')[0];
			var increase = quantityContainer.getElementsByClassName('increase')[0];
			var decrease = quantityContainer.getElementsByClassName('decrease')[0];
			increase.addEventListener('click', function (e) { increaseValue(e, quantityAmount); });
			decrease.addEventListener('click', function (e) { decreaseValue(e, quantityAmount); });
		}

		function init() {
			for (var i = 0; i < quantity.length; i++) {
				createBindings(quantity[i]);
			}
		};

		function increaseValue(event, quantityAmount) {
			value = parseInt(quantityAmount.value, 10);

			value = isNaN(value) ? 0 : value;
			value++;
			quantityAmount.value = value;
		}

		function decreaseValue(event, quantityAmount) {
			value = parseInt(quantityAmount.value, 10);

			value = isNaN(value) ? 0 : value;
			if (value > 0) value--;

			quantityAmount.value = value;
		}
		init();

	};
	sitePlusMinus();
	const menuBtn = document.getElementById("menuBtn");
	const navbar = document.getElementById("navbar");

	menuBtn.addEventListener("click", () => {
		navbar.classList.toggle("active");
	});

})()


/* =========================================
   NOWAZA POPUP CONTROLS
========================================= */

const nowazaPopup = document.getElementById('nowazaModal');

let nowazaPreviousFocus = null;

function openNowazaModal() {

  nowazaPreviousFocus = document.activeElement;

  nowazaPopup.classList.add('active');

  document.body.style.overflow = 'hidden';

  setTimeout(() => {
    nowazaPopup.querySelector('.nowaza-dismiss').focus();
  }, 500);

}

function closeNowazaModal() {

  nowazaPopup.classList.remove('active');

  document.body.style.overflow = '';

  if (nowazaPreviousFocus) {
    nowazaPreviousFocus.focus();
  }

}


/* AUTO OPEN */

window.addEventListener('load', function() {

  setTimeout(openNowazaModal, 700);

});


/* CLICK OUTSIDE */

nowazaPopup.addEventListener('click', function(event) {

  if (event.target === nowazaPopup) {
    closeNowazaModal();
  }

});


/* ESCAPE KEY */

document.addEventListener('keydown', function(event) {

  if (
    event.key === 'Escape' &&
    nowazaPopup.classList.contains('active')
  ) {
    closeNowazaModal();
  }

});

function startNewSlider() {

    const track = document.getElementById("new_items");
    const slider = document.querySelector(".slider");

    if (!track || !slider) return;

    const images = track.querySelectorAll("img");

    if (images.length === 0) return;

    Promise.all(
        Array.from(images).map(img => {
            if (img.complete) return Promise.resolve();

            return new Promise(resolve => {
                img.addEventListener("load", resolve, { once: true });
                img.addEventListener("error", resolve, { once: true });
            });
        })
    ).then(() => {

        const distance = track.scrollWidth - slider.clientWidth;

        if (distance <= 0) return;

        const duration = distance / 60;

        track.style.animation = "none";
        track.style.setProperty("--scroll-distance", `-${distance}px`);

        void track.offsetWidth;

        track.style.animation = `scroll ${duration}s linear infinite`;

    });
}

// Wait for backend content
window.addEventListener("load", startNewSlider);

// Also try after backend rendering
setTimeout(startNewSlider, 1000);
setTimeout(startNewSlider, 2500);


document.addEventListener("DOMContentLoaded", function () {

    const dropdown = document.getElementById("currencyDropdown");
    const toggle = document.getElementById("currencyToggle");
    const flag = document.getElementById("currencyFlag");
    const code = document.getElementById("currencyCode");

    const options = document.querySelectorAll(".currency-option");

    // Open / Close Dropdown
    toggle.addEventListener("click", function (e) {
        e.stopPropagation();
        dropdown.classList.toggle("open");
    });

    // Select Currency
    options.forEach(function (option) {

        option.addEventListener("click", function () {

            const selectedCode = this.dataset.code;
            const selectedFlag = this.dataset.flag;

            // Update selected currency
            flag.src = selectedFlag;
            flag.alt = selectedCode + " Flag";
            code.textContent = selectedCode;

            // Active selection
            options.forEach(function (item) {
                item.classList.remove("active");
            });

            this.classList.add("active");

            // Close dropdown
            dropdown.classList.remove("open");

            // Save selected currency
            localStorage.setItem("nowazaCurrency", selectedCode);

            // Notify other website scripts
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
        const savedOption = document.querySelector(
            '.currency-option[data-code="' + savedCurrency + '"]'
        );

        if (savedOption) {
            savedOption.click();
        }
    }

    // Close when clicking outside
    document.addEventListener("click", function (e) {
        if (!dropdown.contains(e.target)) {
            dropdown.classList.remove("open");
        }
    });

});
