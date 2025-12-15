// Элементы DOM
const titleInput = document.getElementById('artifact-title');
const categoryInput = document.getElementById('artifact-category');
const imageInput = document.getElementById('artifact-image');
const addBtn = document.getElementById('add-btn');
const gallery = document.getElementById('gallery');
const searchInput = document.getElementById('search-input');
const categoriesTabs = document.getElementById('categories-tabs');
const themeToggle = document.getElementById('theme-toggle');
const counterElement = document.getElementById('counter');
const errorBanner = document.getElementById('error-banner');
const modal = document.getElementById('modal');
const closeModalBtn = document.getElementById('close-modal');
const modalImage = document.getElementById('modal-image');
const modalTitle = document.getElementById('modal-title');
const modalCategory = document.getElementById('modal-category');

// Данные
let artifacts = [];
let categories = new Set(['all']);
let favoriteCount = 0;
let totalCount = 0;

// Инициализация
function init() {
    // Загрузка из localStorage
    const saved = localStorage.getItem('artifacts');
    if (saved) {
        artifacts = JSON.parse(saved);
        artifacts.forEach(art => categories.add(art.category));
        updateGallery();
    }
    
    // Создание вкладок категорий
    updateCategoryTabs();
    
    // События
    addBtn.addEventListener('click', addArtifact);
    searchInput.addEventListener('input', filterGallery);
    themeToggle.addEventListener('click', toggleTheme);
    closeModalBtn.addEventListener('click', () => modal.classList.add('hidden'));
    
    // Закрытие модального окна по клику вне его
    modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.add('hidden');
    });
    
    updateCounter();
}

// Добавление артефакта
function addArtifact() {
    const title = titleInput.value.trim();
    const category = categoryInput.value.trim();
    const image = imageInput.value.trim();
    
    // Проверка заполненности полей
    if (!title || !category || !image) {
        showErrorBanner();
        return;
    }
    
    // Проверка URL изображения
    if (!isValidUrl(image)) {
        errorBanner.textContent = '⚠️ Введите корректный URL изображения!';
        showErrorBanner();
        return;
    }
    
    // Создание объекта артефакта
    const artifact = {
        id: Date.now(),
        title,
        category,
        image,
        favorite: false,
        createdAt: new Date().toISOString()
    };
    
    // Добавление в массив
    artifacts.push(artifact);
    
    // Добавление категории
    if (!categories.has(category)) {
        categories.add(category);
        updateCategoryTabs();
    }
    
    // Очистка формы
    titleInput.value = '';
    categoryInput.value = '';
    imageInput.value = '';
    
    // Обновление UI
    updateGallery();
    updateCounter();
    hideErrorBanner();
    
    // Сохранение в localStorage
    saveToLocalStorage();
}

// Создание карточки
function createCard(artifact) {
    const card = document.createElement('div');
    card.className = 'card';
    card.dataset.id = artifact.id;
    card.dataset.category = artifact.category;
    
    if (artifact.favorite) card.classList.add('favorite');
    
    card.innerHTML = `
        <div class="favorite-star">⭐</div>
        <img src="${artifact.image}" alt="${artifact.title}" class="card-image" loading="lazy">
        <div class="card-content">
            <h3 class="card-title">${artifact.title}</h3>
            <span class="card-category">${artifact.category}</span>
            <div class="card-actions">
                <button class="card-btn favorite-btn ${artifact.favorite ? 'favorited' : ''}">
                    <i class="fas fa-star"></i>
                    ${artifact.favorite ? 'В избранном' : 'В избранное'}
                </button>
                <button class="card-btn delete-btn">
                    <i class="fas fa-trash"></i> Удалить
                </button>
            </div>
        </div>
    `;
    
    // События карточки
    const favoriteBtn = card.querySelector('.favorite-btn');
    const deleteBtn = card.querySelector('.delete-btn');
    const cardImage = card.querySelector('.card-image');
    
    favoriteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFavorite(artifact.id);
    });
    
    deleteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteArtifact(artifact.id);
    });
    
    card.addEventListener('click', () => openModal(artifact));
    
    // Эффект при наведении
    card.addEventListener('mouseover', () => {
        card.style.boxShadow = '0 15px 30px rgba(0,0,0,0.2)';
    });
    
    card.addEventListener('mouseout', () => {
        card.style.boxShadow = '0 5px 15px rgba(0,0,0,0.1)';
    });
    
    return card;
}

// Обновление галереи
function updateGallery() {
    gallery.innerHTML = '';
    
    if (artifacts.length === 0) {
        gallery.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-images"></i>
                <p>Галерея пуста. Добавьте первый артефакт!</p>
            </div>
        `;
        return;
    }
    
    artifacts.forEach(artifact => {
        gallery.appendChild(createCard(artifact));
    });
}

// Фильтрация
function filterGallery() {
    const searchTerm = searchInput.value.toLowerCase();
    const cards = document.querySelectorAll('.card');
    
    cards.forEach(card => {
        const category = card.dataset.category.toLowerCase();
        const title = card.querySelector('.card-title').textContent.toLowerCase();
        
        if (category.includes(searchTerm) || title.includes(searchTerm)) {
            card.style.display = 'block';
        } else {
            card.style.display = 'none';
        }
    });
}

// Избранное
function toggleFavorite(id) {
    const artifact = artifacts.find(a => a.id === id);
    if (!artifact) return;
    
    artifact.favorite = !artifact.favorite;
    updateGallery();
    updateCounter();
    saveToLocalStorage();
}

// Удаление
function deleteArtifact(id) {
    if (!confirm('Удалить этот артефакт?')) return;
    
    artifacts = artifacts.filter(a => a.id !== id);
    updateGallery();
    updateCounter();
    
    // Проверка категорий
    updateCategoriesFromArtifacts();
    saveToLocalStorage();
}

// Обновление вкладок категорий
function updateCategoryTabs() {
    categoriesTabs.innerHTML = '<button class="category-tab active" data-category="all">Все</button>';
    
    Array.from(categories)
        .filter(cat => cat !== 'all')
        .forEach(category => {
            const tab = document.createElement('button');
            tab.className = 'category-tab';
            tab.textContent = category;
            tab.dataset.category = category;
            
            tab.addEventListener('click', () => {
                // Активация вкладки
                document.querySelectorAll('.category-tab').forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                
                // Фильтрация по категории
                const selectedCategory = tab.dataset.category;
                const cards = document.querySelectorAll('.card');
                
                cards.forEach(card => {
                    if (selectedCategory === 'all' || card.dataset.category === selectedCategory) {
                        card.style.display = 'block';
                    } else {
                        card.style.display = 'none';
                    }
                });
            });
            
            categoriesTabs.appendChild(tab);
        });
}

// Обновление категорий из артефактов
function updateCategoriesFromArtifacts() {
    const newCategories = new Set(['all']);
    artifacts.forEach(art => newCategories.add(art.category));
    
    if (newCategories.size !== categories.size) {
        categories = newCategories;
        updateCategoryTabs();
    }
}

// Смена темы
function toggleTheme() {
    document.body.classList.toggle('dark-theme');
    const icon = themeToggle.querySelector('i');
    
    if (document.body.classList.contains('dark-theme')) {
        icon.className = 'fas fa-sun';
        themeToggle.innerHTML = '<i class="fas fa-sun"></i> Светлая тема';
        localStorage.setItem('theme', 'dark');
    } else {
        icon.className = 'fas fa-moon';
        themeToggle.innerHTML = '<i class="fas fa-moon"></i> Тёмная тема';
        localStorage.setItem('theme', 'light');
    }
}

// Обновление счётчика
function updateCounter() {
    totalCount = artifacts.length;
    favoriteCount = artifacts.filter(a => a.favorite).length;
    
    counterElement.textContent = `${totalCount} (${favoriteCount} в избранном)`;
}

// Модальное окно
function openModal(artifact) {
    modalImage.src = artifact.image;
    modalImage.alt = artifact.title;
    modalTitle.textContent = artifact.title;
    modalCategory.textContent = `Категория: ${artifact.category}`;
    
    modal.classList.remove('hidden');
}

// Обработка ошибок
function showErrorBanner() {
    errorBanner.classList.remove('hidden');
    setTimeout(hideErrorBanner, 5000);
}

function hideErrorBanner() {
    errorBanner.classList.add('hidden');
}

function isValidUrl(string) {
    try {
        new URL(string);
        return true;
    } catch (_) {
        return false;
    }
}

// LocalStorage
function saveToLocalStorage() {
    localStorage.setItem('artifacts', JSON.stringify(artifacts));
}

// Загрузка темы
function loadTheme() {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-theme');
        themeToggle.innerHTML = '<i class="fas fa-sun"></i> Светлая тема';
    }
}

// Инициализация при загрузке
document.addEventListener('DOMContentLoaded', () => {
    loadTheme();
    init();
});