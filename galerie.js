/**
 * Gallery overlay + lightbox viewer
 * Images are auto-detected by sequential numbering: 1.jpg, 2.jpg, 3.jpg...
 * Supported formats: jpg, jpeg, png, webp, gif
 * Just drop numbered files into galerie/YEAR/ and refresh.
 */
(function() {
    'use strict';

    var BASE = 'galerie';
    var EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'gif'];

    function probeImage(path, num, exts) {
        return new Promise(function(resolve) {
            if (!exts.length) { resolve(null); return; }
            var src = path + num + '.' + exts[0];
            var img = new Image();
            img.onload = function() { resolve(src); };
            img.onerror = function() {
                probeImage(path, num, exts.slice(1)).then(resolve);
            };
            img.src = src;
        });
    }

    function loadPhotos(year) {
        var path = BASE + '/' + year + '/';
        var photos = [];
        var num = 1;

        return new Promise(function(resolve) {
            function next() {
                probeImage(path, num, EXTENSIONS).then(function(src) {
                    if (src) {
                        photos.push(src);
                        num++;
                        next();
                    } else {
                        resolve(photos);
                    }
                });
            }
            next();
        });
    }

    // Build overlay + lightbox
    var overlay = document.createElement('div');
    overlay.className = 'gallery-overlay';
    overlay.innerHTML =
        '<div class="gallery-overlay-backdrop"></div>' +
        '<div class="gallery-overlay-panel">' +
            '<button class="gallery-overlay-close" aria-label="Zavřít">&times;</button>' +
            '<h2 class="gallery-overlay-title"></h2>' +
            '<div class="gallery-overlay-body"></div>' +
        '</div>';
    document.body.appendChild(overlay);

    var lb = document.createElement('div');
    lb.className = 'lightbox';
    lb.innerHTML =
        '<div class="lightbox-overlay"></div>' +
        '<button class="lightbox-close" aria-label="Zavřít">&times;</button>' +
        '<button class="lightbox-prev" aria-label="Předchozí">&#10094;</button>' +
        '<button class="lightbox-next" aria-label="Další">&#10095;</button>' +
        '<div class="lightbox-content"><img src="" alt=""></div>' +
        '<div class="lightbox-counter"></div>';
    document.body.appendChild(lb);

    var photos = [];
    var currentIndex = 0;

    function openOverlay(year) {
        overlay.querySelector('.gallery-overlay-title').textContent = 'Galerie ' + year;
        var body = overlay.querySelector('.gallery-overlay-body');
        body.innerHTML = '<p style="text-align:center;color:#888;padding:2rem;">Načítám fotky...</p>';
        overlay.classList.add('active');
        document.body.style.overflow = 'hidden';

        loadPhotos(year).then(function(list) {
            photos = list;
            if (!photos.length) {
                body.innerHTML = '<p style="text-align:center;color:#888;padding:3rem 0;">Zatím zde nejsou žádné fotky.<br>Fotky budou přidány po skončení tábora.</p>';
                return;
            }
            body.className = 'gallery-overlay-body gallery-grid';
            body.innerHTML = photos.map(function(src, i) {
                return '<div class="gallery-thumb" data-i="' + i + '"><img src="' + src + '" alt="Fotka ' + (i+1) + '" loading="lazy"></div>';
            }).join('');
            body.querySelectorAll('.gallery-thumb').forEach(function(el) {
                el.addEventListener('click', function() { openLightbox(parseInt(el.dataset.i)); });
            });
        });
    }

    function closeOverlay() {
        overlay.classList.remove('active');
        if (!lb.classList.contains('active')) document.body.style.overflow = '';
    }

    overlay.querySelector('.gallery-overlay-backdrop').addEventListener('click', closeOverlay);
    overlay.querySelector('.gallery-overlay-close').addEventListener('click', closeOverlay);

    function openLightbox(i) {
        currentIndex = i;
        showPhoto();
        lb.classList.add('active');
    }

    function closeLightbox() {
        lb.classList.remove('active');
        if (!overlay.classList.contains('active')) document.body.style.overflow = '';
    }

    function navigate(dir) {
        currentIndex = (currentIndex + dir + photos.length) % photos.length;
        showPhoto();
    }

    function showPhoto() {
        var img = lb.querySelector('.lightbox-content img');
        img.src = photos[currentIndex];
        img.alt = 'Fotka ' + (currentIndex + 1);
        lb.querySelector('.lightbox-counter').textContent = (currentIndex + 1) + ' / ' + photos.length;
    }

    lb.querySelector('.lightbox-overlay').addEventListener('click', closeLightbox);
    lb.querySelector('.lightbox-close').addEventListener('click', closeLightbox);
    lb.querySelector('.lightbox-prev').addEventListener('click', function() { navigate(-1); });
    lb.querySelector('.lightbox-next').addEventListener('click', function() { navigate(1); });

    document.addEventListener('keydown', function(e) {
        if (lb.classList.contains('active')) {
            if (e.key === 'Escape') closeLightbox();
            if (e.key === 'ArrowLeft') navigate(-1);
            if (e.key === 'ArrowRight') navigate(1);
        } else if (overlay.classList.contains('active')) {
            if (e.key === 'Escape') closeOverlay();
        }
    });

    document.querySelectorAll('.year-card').forEach(function(card) {
        card.addEventListener('click', function(e) {
            e.preventDefault();
            var yearNum = card.querySelector('.year-number').textContent.trim();
            openOverlay(yearNum);
        });
    });
})();
