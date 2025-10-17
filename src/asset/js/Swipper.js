document.addEventListener('DOMContentLoaded', function() {
    const swiper = new Swiper('.tech-swiper', {
        slidesPerView: 'auto',
        spaceBetween: 30,
        loop: true,
        allowTouchMove: true,
        speed: 5000, // kecepatan transisi
        autoplay: {
            delay: 0, // langsung lanjut ke slide berikutnya
            disableOnInteraction: false,
            pauseOnMouseEnter: true,
        },
        breakpoints: {
            320: {
                spaceBetween: 20
            },
            480: {
                spaceBetween: 30
            },
            640: {
                spaceBetween: 40
            }
        }
    });

    swiper.autoplay.start();
});
