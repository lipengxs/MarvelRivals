(() => {
    const banner = document.currentScript.closest('.adsterra-banner');
    const header = document.querySelector('body > header');
    const update = () => {
        const scale = Math.min(1, banner.clientWidth / 468);
        banner.style.setProperty('--adsterra-header-height', `${header.getBoundingClientRect().height}px`);
        banner.style.setProperty('--adsterra-scale', scale);
        banner.style.setProperty('--adsterra-height', `${60 * scale}px`);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(header);
    observer.observe(banner);
})();
