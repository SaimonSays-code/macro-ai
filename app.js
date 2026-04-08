// MacroAI - Main Application Logic
// Handles UI interactions, daily tracking, Chart.js, AOS, and localStorage persistence

class MacroApp {
  constructor() {
    this.ai = new FoodAI(FOOD_DATABASE);
    this.selectedFood = null;
    this.dailyEntries = [];
    this.goals = { calories: 2000, protein: 150, carbs: 250, fat: 65 };
    this.macroChart = null;

    this.init();
  }

  init() {
    this.loadState();
    this.initAOS();
    this.initChart();
    this.setupEventListeners();
    this.renderCategories();
    this.renderDailyLog();
    this.updateSummary();
    this.updateGoals();
    this.setDate();
    this.setFoodCount();
  }

  // === LIBRARIES INIT ===

  initAOS() {
    AOS.init({
      duration: 600,
      easing: 'ease-out-cubic',
      once: true,
      offset: 50,
    });
  }

  initChart() {
    const ctx = document.getElementById('macroChart').getContext('2d');
    this.macroChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Протеин', 'Въглехидрати', 'Мазнини'],
        datasets: [{
          data: [0, 0, 0],
          backgroundColor: [
            'rgba(59, 130, 246, 0.85)',
            'rgba(245, 158, 11, 0.85)',
            'rgba(236, 72, 153, 0.85)',
          ],
          borderColor: [
            'rgba(59, 130, 246, 1)',
            'rgba(245, 158, 11, 1)',
            'rgba(236, 72, 153, 1)',
          ],
          borderWidth: 2,
          hoverBorderWidth: 3,
          hoverOffset: 6,
          spacing: 2,
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        cutout: '72%',
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: 'rgba(18, 18, 42, 0.95)',
            titleFont: { family: 'Inter', weight: '600' },
            bodyFont: { family: 'Inter' },
            padding: 12,
            cornerRadius: 10,
            borderColor: 'rgba(255,255,255,0.1)',
            borderWidth: 1,
            callbacks: {
              label: function(context) {
                return ` ${context.label}: ${context.parsed}g`;
              }
            }
          }
        },
        animation: {
          animateRotate: true,
          duration: 800,
          easing: 'easeOutQuart',
        }
      }
    });
  }

  updateChart(summary) {
    const hasData = summary.totalProtein > 0 || summary.totalCarbs > 0 || summary.totalFat > 0;

    if (hasData) {
      this.macroChart.data.datasets[0].data = [
        summary.totalProtein,
        summary.totalCarbs,
        summary.totalFat,
      ];
      this.macroChart.data.datasets[0].backgroundColor = [
        'rgba(59, 130, 246, 0.85)',
        'rgba(245, 158, 11, 0.85)',
        'rgba(236, 72, 153, 0.85)',
      ];
    } else {
      // Show empty state ring
      this.macroChart.data.datasets[0].data = [1];
      this.macroChart.data.datasets[0].backgroundColor = ['rgba(255,255,255,0.05)'];
    }
    this.macroChart.update();

    // Update center text
    document.getElementById('chartCalories').textContent = summary.totalCalories;
  }

  // === STATE MANAGEMENT ===

  loadState() {
    try {
      const today = this.getTodayKey();
      const data = localStorage.getItem(`macroai_${today}`);
      if (data) {
        this.dailyEntries = JSON.parse(data);
      }

      const goals = localStorage.getItem('macroai_goals');
      if (goals) {
        this.goals = JSON.parse(goals);
        document.getElementById('goalCalories').value = this.goals.calories;
        document.getElementById('goalProtein').value = this.goals.protein;
        document.getElementById('goalCarbs').value = this.goals.carbs;
        document.getElementById('goalFat').value = this.goals.fat;
      }
    } catch (e) {
      console.error('Error loading state:', e);
    }
  }

  saveState() {
    const today = this.getTodayKey();
    localStorage.setItem(`macroai_${today}`, JSON.stringify(this.dailyEntries));
    localStorage.setItem('macroai_goals', JSON.stringify(this.goals));
  }

  getTodayKey() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }

  setDate() {
    const now = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('currentDate').textContent = now.toLocaleDateString('bg-BG', options);
  }

  setFoodCount() {
    document.getElementById('foodCount').textContent = this.ai.getAllFoods().length;
  }

  // === EVENT LISTENERS ===

  setupEventListeners() {
    // Search
    const searchInput = document.getElementById('foodSearch');
    const clearBtn = document.getElementById('clearSearch');

    searchInput.addEventListener('input', (e) => {
      const query = e.target.value;
      clearBtn.style.display = query ? 'flex' : 'none';
      this.handleSearch(query);
    });

    searchInput.addEventListener('focus', () => {
      const query = searchInput.value;
      if (query.length > 0) this.handleSearch(query);
    });

    clearBtn.addEventListener('click', () => {
      searchInput.value = '';
      clearBtn.style.display = 'none';
      this.hideSearchResults();
    });

    // Close search results on outside click
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.search-container')) {
        this.hideSearchResults();
      }
    });

    // Grams input
    const gramsInput = document.getElementById('gramsInput');
    gramsInput.addEventListener('input', () => this.updatePreview());

    // Quick gram buttons
    document.querySelectorAll('.quick-gram-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.quick-gram-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        gramsInput.value = btn.dataset.grams;
        this.updatePreview();
      });
    });

    // Add food button
    document.getElementById('addFoodBtn').addEventListener('click', () => this.addFood());

    // Remove selected
    document.getElementById('removeSelected').addEventListener('click', () => this.deselectFood());

    // Clear log
    document.getElementById('clearLog').addEventListener('click', () => {
      if (this.dailyEntries.length === 0) return;
      if (confirm('Сигурен ли си, че искаш да изчистиш целия дневник за днес?')) {
        this.dailyEntries = [];
        this.saveState();
        this.renderDailyLog();
        this.updateSummary();
        this.updateGoals();
        this.showToast('Дневникът е изчистен');
      }
    });

    // Custom food form toggle
    document.getElementById('toggleCustomForm').addEventListener('click', () => {
      const form = document.getElementById('customFoodForm');
      form.style.display = form.style.display === 'none' ? 'block' : 'none';
    });

    // Save custom food
    document.getElementById('saveCustomFood').addEventListener('click', () => this.saveCustomFood());

    // Goals
    ['goalCalories', 'goalProtein', 'goalCarbs', 'goalFat'].forEach(id => {
      document.getElementById(id).addEventListener('change', () => this.updateGoalValues());
    });

    // Keyboard shortcut: Enter to add food
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && this.selectedFood) {
        e.preventDefault();
        this.addFood();
      }
    });

    // Custom spinner buttons (+ / -)
    document.querySelectorAll('.spin-btn').forEach(btn => {
      const applyStep = () => {
        const input = btn.closest('.number-spinner').querySelector('input[type="number"]');
        const step = parseFloat(btn.dataset.step) || 1;
        const min = parseFloat(input.min) || 0;
        const max = parseFloat(input.max) || Infinity;
        let value = parseFloat(input.value) || 0;

        if (btn.classList.contains('spin-up')) {
          value = Math.min(value + step, max);
        } else {
          value = Math.max(value - step, min);
        }
        input.value = value;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      };

      btn.addEventListener('click', applyStep);

      let interval;
      btn.addEventListener('mousedown', () => {
        interval = setInterval(applyStep, 120);
      });
      btn.addEventListener('mouseup', () => clearInterval(interval));
      btn.addEventListener('mouseleave', () => clearInterval(interval));
    });
  }

  // === SEARCH ===

  handleSearch(query) {
    if (query.length < 1) {
      this.hideSearchResults();
      return;
    }

    const results = this.ai.search(query);
    this.renderSearchResults(results, query);
  }

  renderSearchResults(results, query) {
    const container = document.getElementById('searchResults');

    if (results.length === 0) {
      container.innerHTML = `
        <div class="no-results">
          <p>Не е намерена храна за "<strong>${this.escapeHtml(query)}</strong>"</p>
          <button class="estimate-btn" onclick="app.scrollToCustomForm()">
            <i class="fa-solid fa-plus"></i> Добави нова храна в базата
          </button>
        </div>
      `;
      container.style.display = 'block';
      return;
    }

    container.innerHTML = results.map(({ food }) => {
      const icon = CATEGORY_ICONS[food.category] || '🍽️';
      return `
        <div class="search-result-item" data-food-name="${this.escapeHtml(food.name)}">
          <div class="result-info">
            <span class="result-category">${icon}</span>
            <span class="result-name">${this.highlightMatch(food.name, query)}</span>
          </div>
          <div class="result-macros">
            <span class="result-macro" style="color: var(--calories-color);"><i class="fa-solid fa-fire-flame-curved"></i> ${food.calories}</span>
            <span class="result-macro" style="color: var(--protein-color);">П ${food.protein}g</span>
            <span class="result-macro" style="color: var(--carbs-color);">В ${food.carbs}g</span>
            <span class="result-macro" style="color: var(--fat-color);">М ${food.fat}g</span>
          </div>
        </div>
      `;
    }).join('');

    container.querySelectorAll('.search-result-item').forEach(item => {
      item.addEventListener('click', () => {
        const foodName = item.dataset.foodName;
        const food = this.ai.getAllFoods().find(f => f.name === foodName);
        if (food) this.selectFood(food);
      });
    });

    container.style.display = 'block';
  }

  highlightMatch(text, query) {
    const regex = new RegExp(`(${this.escapeRegex(query)})`, 'gi');
    return text.replace(regex, '<strong style="color: var(--accent);">$1</strong>');
  }

  escapeRegex(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  hideSearchResults() {
    document.getElementById('searchResults').style.display = 'none';
  }

  // === FOOD SELECTION ===

  selectFood(food) {
    this.selectedFood = food;
    this.hideSearchResults();

    const icon = CATEGORY_ICONS[food.category] || '🍽️';
    document.getElementById('selectedCategory').textContent = icon;
    document.getElementById('selectedName').textContent = food.name;
    document.getElementById('selectedFood').style.display = 'block';

    document.getElementById('gramsInput').value = 100;
    document.querySelectorAll('.quick-gram-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.grams === '100');
    });

    this.updatePreview();

    document.getElementById('foodSearch').value = '';
    document.getElementById('clearSearch').style.display = 'none';
  }

  deselectFood() {
    this.selectedFood = null;
    document.getElementById('selectedFood').style.display = 'none';
  }

  updatePreview() {
    if (!this.selectedFood) return;

    const grams = parseFloat(document.getElementById('gramsInput').value) || 0;
    const macros = this.ai.calculateMacros(this.selectedFood, grams);

    document.getElementById('previewCalories').textContent = macros.calories;
    document.getElementById('previewProtein').textContent = macros.protein + 'g';
    document.getElementById('previewCarbs').textContent = macros.carbs + 'g';
    document.getElementById('previewFat').textContent = macros.fat + 'g';

    document.querySelectorAll('.quick-gram-btn').forEach(b => {
      b.classList.toggle('active', parseInt(b.dataset.grams) === grams);
    });
  }

  // === ADD FOOD TO LOG ===

  addFood() {
    if (!this.selectedFood) return;

    const grams = parseFloat(document.getElementById('gramsInput').value) || 0;
    if (grams <= 0) {
      this.showToast('Моля, въведи грамаж!', true);
      return;
    }

    const macros = this.ai.calculateMacros(this.selectedFood, grams);
    macros.id = Date.now();
    macros.time = new Date().toLocaleTimeString('bg-BG', { hour: '2-digit', minute: '2-digit' });

    this.dailyEntries.push(macros);
    this.saveState();
    this.renderDailyLog();
    this.updateSummary();
    this.updateGoals();
    this.deselectFood();

    this.showToast(`${macros.name} (${grams}g) добавено!`);
    document.getElementById('foodSearch').focus();
  }

  removeEntry(id) {
    this.dailyEntries = this.dailyEntries.filter(e => e.id !== id);
    this.saveState();
    this.renderDailyLog();
    this.updateSummary();
    this.updateGoals();
  }

  // === RENDERING ===

  renderDailyLog() {
    const container = document.getElementById('logEntries');

    if (this.dailyEntries.length === 0) {
      container.innerHTML = '';
      container.appendChild(this.createEmptyLogElement());
      return;
    }

    container.innerHTML = this.dailyEntries.map(entry => {
      const icon = CATEGORY_ICONS[entry.category] || '🍽️';
      return `
        <div class="log-entry" data-id="${entry.id}">
          <div class="log-entry-info">
            <span class="log-entry-icon">${icon}</span>
            <div class="log-entry-details">
              <div class="log-entry-name">${this.escapeHtml(entry.name)}</div>
              <div class="log-entry-grams">${entry.grams}g · ${entry.time}</div>
            </div>
          </div>
          <div class="log-entry-macros">
            <div class="log-macro">
              <span class="log-macro-value">${entry.calories}</span>
              <span class="log-macro-label">kcal</span>
            </div>
            <div class="log-macro">
              <span class="log-macro-value">${entry.protein}g</span>
              <span class="log-macro-label">Прот.</span>
            </div>
            <div class="log-macro">
              <span class="log-macro-value">${entry.carbs}g</span>
              <span class="log-macro-label">Въгл.</span>
            </div>
            <div class="log-macro">
              <span class="log-macro-value">${entry.fat}g</span>
              <span class="log-macro-label">Мазн.</span>
            </div>
          </div>
          <button class="log-entry-delete" onclick="app.removeEntry(${entry.id})" title="Премахни">
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </div>
      `;
    }).join('');
  }

  createEmptyLogElement() {
    const div = document.createElement('div');
    div.className = 'empty-log';
    div.id = 'emptyLog';
    div.innerHTML = `
      <i class="fa-solid fa-bowl-food empty-icon"></i>
      <p>Все още няма добавени храни за днес.</p>
      <p class="empty-hint">Използвай търсачката горе, за да започнеш!</p>
    `;
    return div;
  }

  updateSummary() {
    const summary = this.ai.getDailySummary(this.dailyEntries);

    this.animateValue('totalCalories', summary.totalCalories);
    this.animateValue('totalProtein', summary.totalProtein);
    this.animateValue('totalCarbs', summary.totalCarbs);
    this.animateValue('totalFat', summary.totalFat);

    // Macro bar
    document.getElementById('proteinBar').style.width = summary.proteinPercent + '%';
    document.getElementById('carbsBar').style.width = summary.carbsPercent + '%';
    document.getElementById('fatBar').style.width = summary.fatPercent + '%';

    document.getElementById('proteinPercent').textContent = summary.proteinPercent;
    document.getElementById('carbsPercent').textContent = summary.carbsPercent;
    document.getElementById('fatPercent').textContent = summary.fatPercent;

    // Update Chart.js donut
    this.updateChart(summary);
  }

  animateValue(elementId, target) {
    const el = document.getElementById(elementId);
    const current = parseFloat(el.textContent) || 0;
    const diff = target - current;
    const steps = 20;
    const stepTime = 15;
    let step = 0;

    const timer = setInterval(() => {
      step++;
      const progress = step / steps;
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = current + diff * eased;

      if (Number.isInteger(target)) {
        el.textContent = Math.round(value);
      } else {
        el.textContent = value.toFixed(1);
      }

      if (step >= steps) {
        clearInterval(timer);
        el.textContent = Number.isInteger(target) ? target : target.toFixed(1);
      }
    }, stepTime);
  }

  // === CATEGORIES ===

  renderCategories() {
    const container = document.getElementById('categoryTabs');
    const categories = this.ai.getCategories();

    container.innerHTML = categories.map(cat => {
      const icon = CATEGORY_ICONS[cat] || '🍽️';
      return `<button class="category-tab" data-category="${cat}">${icon} ${cat}</button>`;
    }).join('');

    container.querySelectorAll('.category-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const isActive = tab.classList.contains('active');
        container.querySelectorAll('.category-tab').forEach(t => t.classList.remove('active'));

        if (isActive) {
          document.getElementById('categoryFoods').style.display = 'none';
        } else {
          tab.classList.add('active');
          this.renderCategoryFoods(tab.dataset.category);
        }
      });
    });
  }

  renderCategoryFoods(category) {
    const foods = this.ai.getCategorySuggestions(category);
    const container = document.getElementById('categoryFoods');

    container.innerHTML = foods.map(food => `
      <div class="category-food-item" data-food-name="${this.escapeHtml(food.name)}">
        <span class="cat-food-name">${food.name}</span>
        <span class="cat-food-cals">${food.calories} kcal / 100g</span>
      </div>
    `).join('');

    container.querySelectorAll('.category-food-item').forEach(item => {
      item.addEventListener('click', () => {
        const foodName = item.dataset.foodName;
        const food = this.ai.getAllFoods().find(f => f.name === foodName);
        if (food) {
          this.selectFood(food);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    });

    container.style.display = 'block';
  }

  // === CUSTOM FOOD ===

  saveCustomFood() {
    const name = document.getElementById('customName').value.trim();
    const calories = parseFloat(document.getElementById('customCalories').value) || 0;
    const protein = parseFloat(document.getElementById('customProtein').value) || 0;
    const carbs = parseFloat(document.getElementById('customCarbs').value) || 0;
    const fat = parseFloat(document.getElementById('customFat').value) || 0;
    const fiber = parseFloat(document.getElementById('customFiber').value) || 0;

    if (!name) {
      this.showToast('Моля, въведи име на храната!', true);
      return;
    }

    if (calories === 0 && protein === 0 && carbs === 0 && fat === 0) {
      this.showToast('Моля, въведи поне една хранителна стойност!', true);
      return;
    }

    const food = { name, calories, protein, carbs, fat, fiber };
    this.ai.saveCustomFood(food);

    document.getElementById('customName').value = '';
    document.getElementById('customCalories').value = '';
    document.getElementById('customProtein').value = '';
    document.getElementById('customCarbs').value = '';
    document.getElementById('customFat').value = '';
    document.getElementById('customFiber').value = '';
    document.getElementById('customFoodForm').style.display = 'none';

    this.setFoodCount();
    this.renderCategories();
    this.showToast(`"${name}" е добавена в базата!`);
  }

  scrollToCustomForm() {
    document.getElementById('customFoodForm').style.display = 'block';
    document.getElementById('customName').focus();
    document.querySelector('.custom-food-section').scrollIntoView({ behavior: 'smooth' });
  }

  // === GOALS ===

  updateGoalValues() {
    this.goals.calories = parseInt(document.getElementById('goalCalories').value) || 2000;
    this.goals.protein = parseInt(document.getElementById('goalProtein').value) || 150;
    this.goals.carbs = parseInt(document.getElementById('goalCarbs').value) || 250;
    this.goals.fat = parseInt(document.getElementById('goalFat').value) || 65;
    this.saveState();
    this.updateGoals();
  }

  updateGoals() {
    const summary = this.ai.getDailySummary(this.dailyEntries);

    this.updateGoalBar('goalCaloriesBar', 'goalCaloriesText', summary.totalCalories, this.goals.calories);
    this.updateGoalBar('goalProteinBar', 'goalProteinText', summary.totalProtein, this.goals.protein);
    this.updateGoalBar('goalCarbsBar', 'goalCarbsText', summary.totalCarbs, this.goals.carbs);
    this.updateGoalBar('goalFatBar', 'goalFatText', summary.totalFat, this.goals.fat);
  }

  updateGoalBar(barId, textId, current, goal) {
    const percent = Math.min((current / goal) * 100, 100);
    const bar = document.getElementById(barId);
    bar.style.width = percent + '%';

    if (current > goal) {
      bar.classList.add('over');
    } else {
      bar.classList.remove('over');
    }

    document.getElementById(textId).textContent = `${Math.round(current)} / ${goal}`;
  }

  // === TOAST ===

  showToast(message, isError = false) {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = 'toast' + (isError ? ' error' : '');
    toast.innerHTML = `<i class="fa-solid ${isError ? 'fa-circle-exclamation' : 'fa-circle-check'}"></i> ${this.escapeHtml(message)}`;
    document.body.appendChild(toast);

    requestAnimationFrame(() => {
      toast.classList.add('show');
    });

    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 400);
    }, 2500);
  }
}

// Initialize the app
const app = new MacroApp();
