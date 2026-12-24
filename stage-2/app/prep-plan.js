window.prepPlan={
  "finish": [
    {
      "title": "Готовый соус",
      "note": "Разморозить в холодильнике и тщательно разогреть. Время зависит от объёма порции."
    }
  ],
  "bolognese": [
    {
      "id": "setup",
      "title": "Подготовить место и упаковку",
      "minutes": 15,
      "after": [],
      "resources": {
        "cook": 1
      }
    },
    {
      "id": "beef",
      "title": "Нарезать овощи и говядину, загрузить мультиварку",
      "minutes": 25,
      "after": [
        "setup"
      ],
      "resources": {
        "cook": 1
      }
    },
    {
      "id": "stew",
      "title": "Тушение болоньезе",
      "minutes": 90,
      "after": [
        "beef"
      ],
      "resources": {
        "multi": 1
      }
    },
    {
      "id": "veg",
      "title": "Остальные овощи",
      "minutes": 20,
      "after": [
        "beef"
      ],
      "resources": {
        "cook": 1
      }
    },
    {
      "id": "dry",
      "title": "Сухие смеси",
      "minutes": 20,
      "after": [
        "veg"
      ],
      "resources": {
        "cook": 1
      }
    },
    {
      "id": "dairy",
      "title": "Творожные компоненты",
      "minutes": 25,
      "after": [
        "dry"
      ],
      "resources": {
        "cook": 1
      }
    },
    {
      "id": "chickenA",
      "title": "Курица и начинки, первая часть",
      "minutes": 25,
      "after": [
        "dairy"
      ],
      "resources": {
        "cook": 1
      }
    },
    {
      "id": "portion",
      "title": "Разложить готовое болоньезе в неглубокие ёмкости и убрать в холодильник",
      "minutes": 10,
      "after": [
        "stew",
        "chickenA"
      ],
      "resources": {
        "cook": 1
      }
    },
    {
      "id": "chill",
      "title": "Охлаждение в холодильнике — предварительная оценка",
      "minutes": 60,
      "after": [
        "portion"
      ],
      "resources": {}
    },
    {
      "id": "chickenB",
      "title": "Курица и начинки, завершение",
      "minutes": 10,
      "after": [
        "portion"
      ],
      "resources": {
        "cook": 1
      }
    },
    {
      "id": "fish",
      "title": "Оставшиеся фарш и треска",
      "minutes": 15,
      "after": [
        "chickenB"
      ],
      "resources": {
        "cook": 1
      }
    },
    {
      "id": "pack",
      "title": "Упаковать остальные компоненты",
      "minutes": 20,
      "after": [
        "fish"
      ],
      "resources": {
        "cook": 1
      }
    },
    {
      "id": "clean",
      "title": "Уборка и проверка подписей",
      "minutes": 20,
      "after": [
        "pack"
      ],
      "resources": {
        "cook": 1
      }
    },
    {
      "id": "freeze",
      "title": "Проверить охлаждение, закрыть упаковки и перенести в морозилку",
      "minutes": 5,
      "after": [
        "chill",
        "clean"
      ],
      "resources": {
        "cook": 1
      }
    },
    {
      "id": "reserve",
      "title": "Резерв",
      "minutes": 30,
      "after": [
        "freeze"
      ],
      "resources": {
        "cook": 1
      }
    }
  ],
  "version": "bolognese-v1",
  "kind": "demonstration"
}