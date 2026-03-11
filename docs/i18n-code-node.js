// ==========================================
// Code Node: Translations Helper
// Добавьте этот код в начало workflow как Code node
// Название: "Translations"
// ==========================================

const translations = {
  welcome: {
    ru: "Добро пожаловать, {name}!\n\nЯ бот салона красоты.\n\nУ нас вы можете записаться на:\n• Маникюр\n• Педикюр\n• Стрижка\n\nНажмите кнопку ниже, чтобы записаться.",
    hy: "Բարի գալուստ, {name}!\n\nԵս գեղեցկության սրահի բոտն եմ։\n\nՄեզ մոտ կարող եք գրանցվել՝\n• Մանիկյուր\n• Պեդիկյուր\n• Սանրվածք\n\nՍեղմեք ստորև կոճակը գրանցվելու համար։"
  },
  select_language: {
    text: "Ընտրեք լեզուն / Выберите язык:"
  },
  btn_russian: "Русский",
  btn_armenian: "Հայերեն",
  btn_book: {
    ru: "Записаться",
    hy: "Գրանցվել"
  },
  select_service: {
    ru: "Выберите услугу:",
    hy: "Ընտրեք ծառայությունը:"
  },
  service_manicure: {
    ru: "Маникюр",
    hy: "Մանիկյուր"
  },
  service_pedicure: {
    ru: "Педикюр",
    hy: "Պեդիկյուր"
  },
  service_haircut: {
    ru: "Стрижка",
    hy: "Սանրվածք"
  },
  you_selected: {
    ru: "Вы выбрали: {service}",
    hy: "Դուք ընտրեցիք՝ {service}"
  },
  enter_date: {
    ru: "Введите дату в формате ДД.ММ.ГГГГ\nНапример: 20.01.2026",
    hy: "Մուտքագրեք ամսաթիվը Օր.Ամիս.Տարի ձևաչափով։\nՕրինակ՝ 20.01.2026"
  },
  select_time: {
    ru: "Введите время в формате ЧЧ:ММ\nНапример: 14:00",
    hy: "Մուտքագրեք ժամանակը Ժ:Ր ֆորմատով։\nՕրինակ՝ 14:00"
  },
  enter_name: {
    ru: "Введите ваше имя:",
    hy: "Մուտքագրեք ձեր անունը:"
  },
  confirm_booking: {
    ru: "Проверьте данные записи:\n\nУслуга: {service}\nДата: {date}\nВремя: {time}\nИмя: {name}\n\nВсё верно?",
    hy: "Ստուգեք հետևյալ մանրամասները՝\n\nԾառայություն: {service}\nԱմսաթիվ: {date}\nԺամ: {time}\nԱնուն: {name}\n\nԱմեն ինչ ճիշտ է?"
  },
  btn_confirm: {
    ru: "Подтвердить",
    hy: "Հաստատել"
  },
  btn_cancel: {
    ru: "Отмена",
    hy: "Չեղարկել"
  },
  booking_success: {
    ru: "Ваша запись подтверждена!\n\nУслуга: {service}\nДата: {date}\nВремя: {time}\n\nЖдём вас!",
    hy: "Ձեր գրանցումը հաստատվել է!\n\nԾառայություն: {service}\nԱմսաթիվ: {date}\nԺամ: {time}\n\nՍպասում ենք ձեզ!"
  },
  booking_cancelled: {
    ru: "Запись отменена. Вы можете записаться снова командой /book",
    hy: "Գրանցումը չեղարկվել է։ Դուք կարող եք նորից գրանցվել /book հրամանով"
  },
  error_invalid_date: {
    ru: "Неверный формат даты.\n\nВведите дату в формате ДД.ММ.ГГГГ\nНапример: 20.01.2026",
    hy: "Սխալ ամսաթվի ձևաչափ։\n\nՄուտքագրեք ամսաթիվը Օր.Ամիս.Տարի ձևաչափով\nՕրինակ՝ 20.01.2026"
  },
  error_invalid_time: {
    ru: "Неверный формат времени.\n\nВведите время в формате ЧЧ:ММ\nНапример: 14:00",
    hy: "Ժամանակի ձևաչափը սխալ է։\n\nՄուտքագրեք ժամանակը Ժ:Ր ֆորմատով\nՕրինակ՝ 14:00"
  },
  error_invalid_name: {
    ru: "Неверное имя. Введите ваше имя (только буквы):",
    hy: "Սխալ անուն։ Մուտքագրեք ձեր անունը (միայն տառեր):"
  },
  my_bookings_title: {
    ru: "Ваши записи:",
    hy: "Ձեր գրանցումները:"
  },
  my_bookings_empty: {
    ru: "У вас пока нет записей.",
    hy: "Դուք դեռևս գրանցումներ չունեք։"
  },
  btn_cancel_booking: {
    ru: "Отменить",
    hy: "Չեղարել"
  },
  btn_book_again: {
    ru: "Записаться снова",
    hy: "Նորից գրանցվել"
  },
  select_master: {
    ru: "Выберите мастера:",
    hy: "Ընտրեք մասնագետին:"
  },
  no_masters_available: {
    ru: "Нет доступных мастеров для этой услуги",
    hy: "Այս ծառայության համար մասնագետ չկա"
  },
  reminder_24h: {
    ru: "Напоминаем о записи завтра!\n\nУслуга: {service}\nМастер: {master}\nВремя: {time}",
    hy: "Պարզապես հիշեցում վաղվա այցի մասին!\n\nԾառայություն: {service}\nՄասնագետ: {master}\nԺամ: {time}"
  },
  reminder_2h: {
    ru: "Ваша запись через 2 часа!\n\nУслуга: {service}\nМастер: {master}\nВремя: {time}",
    hy: "Ձեր այցը երկու ժամից է։\n\nԾառայություն: {service}\nՄասնագետ: {master}\nԺամ: {time}"
  },
  wrong_input: {
    ru: "Пожалуйста, используйте кнопки для навигации или введите /start чтобы начать сначала.",
    hy: "Խնդրում ենք օգտագործել կոճակները նավիգացիայի համար կամ մուտքագրեք /start նորից սկսելու համար։"
  },
  booking_error: {
    ru: "Произошла ошибка при создании записи. Попробуйте позже.",
    hy: "Տվյալների գրանցումը ստեղծելիս տեղի ունեցավ սխալ։ Փորձեք ավելի ուշ։"
  },
  btn_try_again: {
    ru: "Попробовать снова",
    hy: "Նորից փորձեք"
  }
};

// Функция получения текста
function getText(key, lang, params = {}) {
  const item = translations[key];
  if (!item) return key;

  let text = typeof item === 'string' ? item : (item[lang] || item.ru || item.text || key);

  // Заменяем плейсхолдеры {param}
  Object.keys(params).forEach(param => {
    text = text.replace(new RegExp(`\\{${param}\\}`, 'g'), params[param]);
  });

  return text;
}

// Функция получения названия услуги на нужном языке
function getServiceName(serviceKey, lang) {
  const map = {
    'service_manicure': translations.service_manicure,
    'service_pedicure': translations.service_pedicure,
    'service_haircut': translations.service_haircut,
    'Маникюр': translations.service_manicure,
    'Педикюр': translations.service_pedicure,
    'Стрижка': translations.service_haircut
  };
  const item = map[serviceKey];
  if (!item) return serviceKey;
  return item[lang] || item.ru;
}

// Экспорт для использования в других нодах
return {
  translations,
  getText,
  getServiceName,
  // Передаём входные данные дальше
  ...$input.first().json
};
