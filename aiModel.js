// AI Model for Food Recognition and Macro Estimation
// Uses fuzzy matching, synonym resolution, and intelligent estimation

class FoodAI {
  constructor(database) {
    this.database = database;
    this.customFoods = this.loadCustomFoods();
    this.searchHistory = [];

    // Bulgarian food synonyms and aliases
    this.synonyms = {
      "пиле": "Пилешко филе (гърди)",
      "пилешко": "Пилешко филе (гърди)",
      "гърди": "Пилешко филе (гърди)",
      "свинско": "Свинско филе",
      "телешко": "Телешко филе",
      "агнешко": "Агнешко месо",
      "пуешко": "Пуешко филе",
      "сьомга": "Сьомга",
      "сомга": "Сьомга",
      "тон": "Тон (консерва)",
      "риба тон": "Тон (пресен)",
      "яйце": "Яйце (цяло)",
      "яйца": "Яйце (цяло)",
      "мляко": "Мляко (3.5%)",
      "кисело мляко": "Кисело мляко (3.6%)",
      "йогурт": "Кисело мляко (3.6%)",
      "сирене": "Сирене (бяло)",
      "кашкавал": "Кашкавал",
      "ориз": "Ориз (бял, сварен)",
      "кафяв ориз": "Ориз (кафяв, сварен)",
      "овесянка": "Овесена каша (сварена)",
      "овесени": "Овесени ядки",
      "хляб": "Хляб (бял)",
      "пълнозърнест хляб": "Хляб (пълнозърнест)",
      "паста": "Паста/Спагети (сварени)",
      "спагети": "Паста/Спагети (сварени)",
      "макарони": "Паста/Спагети (сварени)",
      "картофи": "Картоф",
      "картоф": "Картоф",
      "батат": "Сладък картоф (батат)",
      "домати": "Домат",
      "краставици": "Краставица",
      "салата": "Шопска салата",
      "шопска": "Шопска салата",
      "пица": "Пица (маргарита)",
      "бургер": "Бургер (говежди)",
      "фрийз": "Пържени картофки (фрийз)",
      "картофки": "Пържени картофки (фрийз)",
      "шоколад": "Шоколад (млечен)",
      "мед": "Мед",
      "захар": "Захар (бяла)",
      "зехтин": "Зехтин",
      "олио": "Слънчогледово олио",
      "масло": "Масло",
      "маргарин": "Маргарин",
      "кола": "Кока-Кола",
      "бира": "Бира (светла)",
      "вино": "Вино (червено)",
      "кетчуп": "Кетчуп",
      "майонеза": "Майонеза",
      "банан": "Банан",
      "ябълка": "Ябълка",
      "портокал": "Портокал",
      "ягоди": "Ягоди",
      "авокадо": "Авокадо",
      "броколи": "Броколи",
      "спанак": "Спанак",
      "морков": "Морков",
      "моркови": "Морков",
      "чушки": "Чушка (червена)",
      "чушка": "Чушка (червена)",
      "кебапче": "Кебапче",
      "кебапчета": "Кебапче",
      "кюфте": "Кюфте",
      "кюфтета": "Кюфте",
      "протеин": "Протеинов shake (whey)",
      "whey": "Протеинов shake (whey)",
      "уей": "Протеинов shake (whey)",
      "дюнер": "Гирос/Дюнер",
      "гирос": "Гирос/Дюнер",
      "суши": "Суши (маки ролка)",
      "баница": "Баница",
      "мусака": "Мусака",
      "таратор": "Таратор",
      "боб": "Боб (сварен)",
      "леща": "Леща (сварена)",
      "нахут": "Нахут (сварен)",
      "хумус": "Хумус",
      "бадеми": "Бадеми",
      "орехи": "Орехи",
      "фъстъци": "Фъстъци",
      "кашу": "Кашу",
      "сладолед": "Сладолед (ванилия)",
      "кроасан": "Кроасан",
      "скариди": "Скариди",
      "калмари": "Калмари",
      "бекон": "Бекон",
      "шунка": "Шунка",
      "салам": "Салам",
      "луканка": "Луканка",
      "суджук": "Суджук",
      "наденица": "Наденица",
      "кренвирши": "Кренвирши",
      "лютеница": "Лютеница",
      "гъби": "Гъби (шампиньони)",
      "маслини": "Маслини (черни)",
      "царевица": "Царевица (варена)",
      "грах": "Грах (зелен)",
      "диня": "Диня",
      "пъпеш": "Пъпеш",
      "киви": "Киви",
      "манго": "Манго",
      "ананас": "Ананас",
      "грозде": "Грозде",
      "череши": "Череша",
      "сарми": "Сарми",
      "пълнени чушки": "Пълнени чушки",
      "гювеч": "Гювеч",
    };
  }

  // Load custom foods from localStorage
  loadCustomFoods() {
    try {
      const data = localStorage.getItem('customFoods');
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  // Save custom food
  saveCustomFood(food) {
    food.category = "Потребителски";
    this.customFoods.push(food);
    localStorage.setItem('customFoods', JSON.stringify(this.customFoods));
  }

  // Get all foods (database + custom)
  getAllFoods() {
    return [...this.database, ...this.customFoods];
  }

  // Fuzzy string matching using Levenshtein distance
  levenshteinDistance(a, b) {
    const matrix = Array(b.length + 1).fill(null).map(() => Array(a.length + 1).fill(null));
    for (let i = 0; i <= a.length; i++) matrix[0][i] = i;
    for (let j = 0; j <= b.length; j++) matrix[j][0] = j;
    for (let j = 1; j <= b.length; j++) {
      for (let i = 1; i <= a.length; i++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        matrix[j][i] = Math.min(
          matrix[j][i - 1] + 1,
          matrix[j - 1][i] + 1,
          matrix[j - 1][i - 1] + cost
        );
      }
    }
    return matrix[b.length][a.length];
  }

  // Calculate similarity score (0-1)
  similarity(a, b) {
    const maxLen = Math.max(a.length, b.length);
    if (maxLen === 0) return 1;
    return 1 - this.levenshteinDistance(a, b) / maxLen;
  }

  // Search for foods using AI-like matching
  search(query) {
    if (!query || query.trim().length === 0) return [];

    const normalizedQuery = query.toLowerCase().trim();
    const allFoods = this.getAllFoods();

    // 1. Check exact synonym match
    if (this.synonyms[normalizedQuery]) {
      const synonymMatch = allFoods.find(f => f.name === this.synonyms[normalizedQuery]);
      if (synonymMatch) {
        return [{ food: synonymMatch, score: 1, matchType: "synonym" }];
      }
    }

    // 2. Score each food
    const results = allFoods.map(food => {
      const foodNameLower = food.name.toLowerCase();
      let score = 0;
      let matchType = "fuzzy";

      // Exact match
      if (foodNameLower === normalizedQuery) {
        score = 1;
        matchType = "exact";
      }
      // Starts with query
      else if (foodNameLower.startsWith(normalizedQuery)) {
        score = 0.95;
        matchType = "prefix";
      }
      // Contains query
      else if (foodNameLower.includes(normalizedQuery)) {
        score = 0.85;
        matchType = "contains";
      }
      // Query contains food name word
      else {
        const queryWords = normalizedQuery.split(/\s+/);
        const foodWords = foodNameLower.split(/[\s()\/,]+/).filter(w => w.length > 1);

        let wordMatchCount = 0;
        for (const qWord of queryWords) {
          for (const fWord of foodWords) {
            if (fWord.startsWith(qWord) || qWord.startsWith(fWord)) {
              wordMatchCount++;
              break;
            }
            if (this.similarity(qWord, fWord) > 0.7) {
              wordMatchCount += 0.7;
              break;
            }
          }
        }

        if (wordMatchCount > 0) {
          score = 0.5 + (wordMatchCount / Math.max(queryWords.length, foodWords.length)) * 0.3;
          matchType = "partial";
        } else {
          // Fuzzy match on full string
          score = this.similarity(normalizedQuery, foodNameLower) * 0.5;
        }
      }

      // Check synonym partial matches
      for (const [syn, target] of Object.entries(this.synonyms)) {
        if (syn.includes(normalizedQuery) || normalizedQuery.includes(syn)) {
          if (food.name === target) {
            score = Math.max(score, 0.9);
            matchType = "synonym";
          }
        }
      }

      return { food, score, matchType };
    });

    // Filter and sort
    return results
      .filter(r => r.score > 0.3)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
  }

  // Calculate macros for a given food and weight
  calculateMacros(food, grams) {
    const multiplier = grams / 100;
    return {
      name: food.name,
      category: food.category,
      grams: grams,
      calories: Math.round(food.calories * multiplier * 10) / 10,
      protein: Math.round(food.protein * multiplier * 10) / 10,
      carbs: Math.round(food.carbs * multiplier * 10) / 10,
      fat: Math.round(food.fat * multiplier * 10) / 10,
      fiber: Math.round(food.fiber * multiplier * 10) / 10,
    };
  }

  // Estimate macros for unknown food using AI-like heuristics
  estimateMacros(description) {
    const lower = description.toLowerCase();

    // Category-based estimation
    const meatKeywords = ["месо", "пиле", "свинско", "телешко", "пуешко"];
    const fishKeywords = ["риба", "морск"];
    const carbKeywords = ["хляб", "ориз", "паста", "тесто", "картоф"];
    const veggieKeywords = ["салат", "зеленчук", "домат", "краставиц"];
    const fruitKeywords = ["плод", "ябълк", "банан", "ягод"];
    const dairyKeywords = ["мляко", "сирене", "кашкавал", "извар"];

    let estimated = { calories: 150, protein: 5, carbs: 15, fat: 7, fiber: 2 };

    if (meatKeywords.some(k => lower.includes(k))) {
      estimated = { calories: 200, protein: 25, carbs: 1, fat: 10, fiber: 0 };
    } else if (fishKeywords.some(k => lower.includes(k))) {
      estimated = { calories: 150, protein: 22, carbs: 0, fat: 6, fiber: 0 };
    } else if (carbKeywords.some(k => lower.includes(k))) {
      estimated = { calories: 250, protein: 7, carbs: 45, fat: 3, fiber: 3 };
    } else if (veggieKeywords.some(k => lower.includes(k))) {
      estimated = { calories: 30, protein: 1.5, carbs: 5, fat: 0.3, fiber: 2 };
    } else if (fruitKeywords.some(k => lower.includes(k))) {
      estimated = { calories: 55, protein: 0.7, carbs: 13, fat: 0.2, fiber: 2 };
    } else if (dairyKeywords.some(k => lower.includes(k))) {
      estimated = { calories: 100, protein: 5, carbs: 4, fat: 6, fiber: 0 };
    }

    return {
      ...estimated,
      isEstimated: true,
      confidence: 0.6,
      message: "⚠️ Приблизителна оценка - добавете тази храна в базата за точни стойности"
    };
  }

  // Get daily summary
  getDailySummary(entries) {
    const summary = {
      totalCalories: 0,
      totalProtein: 0,
      totalCarbs: 0,
      totalFat: 0,
      totalFiber: 0,
      mealCount: entries.length,
    };

    entries.forEach(entry => {
      summary.totalCalories += entry.calories;
      summary.totalProtein += entry.protein;
      summary.totalCarbs += entry.carbs;
      summary.totalFat += entry.fat;
      summary.totalFiber += entry.fiber || 0;
    });

    // Round values
    summary.totalCalories = Math.round(summary.totalCalories);
    summary.totalProtein = Math.round(summary.totalProtein * 10) / 10;
    summary.totalCarbs = Math.round(summary.totalCarbs * 10) / 10;
    summary.totalFat = Math.round(summary.totalFat * 10) / 10;
    summary.totalFiber = Math.round(summary.totalFiber * 10) / 10;

    // Calculate macro percentages
    const totalMacroCalories = (summary.totalProtein * 4) + (summary.totalCarbs * 4) + (summary.totalFat * 9);
    if (totalMacroCalories > 0) {
      summary.proteinPercent = Math.round((summary.totalProtein * 4 / totalMacroCalories) * 100);
      summary.carbsPercent = Math.round((summary.totalCarbs * 4 / totalMacroCalories) * 100);
      summary.fatPercent = Math.round((summary.totalFat * 9 / totalMacroCalories) * 100);
    } else {
      summary.proteinPercent = 0;
      summary.carbsPercent = 0;
      summary.fatPercent = 0;
    }

    return summary;
  }

  // Get category suggestions
  getCategorySuggestions(category) {
    return this.getAllFoods().filter(f => f.category === category);
  }

  // Get all unique categories
  getCategories() {
    const cats = new Set(this.getAllFoods().map(f => f.category));
    return [...cats];
  }
}
