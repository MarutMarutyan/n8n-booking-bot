# Инструкция: Подготовка Google Sheets для v1.1

## Документ Google Sheets
ID: `1pjiD5wM9s9tn6nFnbAG-rIsg7jHmuwGNUWhL1RgELBo`

URL: https://docs.google.com/spreadsheets/d/1pjiD5wM9s9tn6nFnbAG-rIsg7jHmuwGNUWhL1RgELBo/edit

---

## Шаг 1: Создать новые листы

### 1.1 Создать лист "Services"

1. Откройте документ Google Sheets по ссылке выше
2. Нажмите "+" внизу страницы (добавить новый лист)
3. Переименуйте лист в "Services"
4. Добавьте заголовки в первую строку (A1:L1):

```
id | studio_id | name_ru | name_hy | description_ru | description_hy | price | duration | active | requires_workplace | created_at | updated_at
```

5. Скопируйте тестовые данные из файла `test_data_services.csv` (см. ниже)

### 1.2 Создать лист "Master_Schedules"

1. Нажмите "+" (добавить новый лист)
2. Переименуйте лист в "Master_Schedules"
3. Добавьте заголовки в первую строку (A1:J1):

```
id | master_id | studio_id | day_of_week | start_time | end_time | break_start | break_end | active | created_at
```

4. Скопируйте тестовые данные из файла `test_data_schedules.csv` (см. ниже)

---

## Шаг 2: Обновить существующие листы

### 2.1 Обновить лист "Bookings"

1. Откройте лист "Bookings"
2. Добавьте новые колонки в конец (после последней существующей колонки):

```
service_id | workplace_id | price | duration | confirmed_by | confirmed_at | cancelled_by | cancelled_at | cancellation_reason
```

**ВАЖНО:** Не удаляйте существующие колонки! Только добавляйте новые в конец.

### 2.2 Обновить лист "Masters"

1. Откройте лист "Masters"
2. Добавьте новые колонки в конец:

```
studio_id | chat_id | specialization_ru | specialization_hy | active | created_at | updated_at
```

3. Заполните значениями для существующих строк:
   - studio_id: `1` (для всех)
   - chat_id: (оставить пустым пока)
   - specialization_ru: например "Маникюр, Педикюр"
   - specialization_hy: например "Manikյur, Pedikյur"
   - active: `TRUE`
   - created_at: `=NOW()`
   - updated_at: `=NOW()`

---

## Тестовые данные

### Services (скопировать в лист Services, начиная со строки 2)

```
1	1	Маникюр	Manikյur	Классический маникюр с покрытием гель-лак	Klasik manikյur gel-lakova mijocov	5000	60	TRUE	TRUE	2026-02-09 10:00:00	2026-02-09 10:00:00
2	1	Педикюр	Pedikյur	Классический педикюр с покрытием гель-лак	Klasik pedikյur gel-lakova mijocov	6000	90	TRUE	TRUE	2026-02-09 10:00:00	2026-02-09 10:00:00
3	1	Стрижка женская	Kankanci khachahatumn	Женская стрижка любой сложности	Kankanci khachahatumn amenatari bardzrutyun	4000	45	TRUE	FALSE	2026-02-09 10:00:00	2026-02-09 10:00:00
4	1	Окрашивание волос	Mazi nerkum	Окрашивание волос профессиональными красителями	Mazi nerkum profesional nerkacanutyamb	8000	120	TRUE	FALSE	2026-02-09 10:00:00	2026-02-09 10:00:00
```

**Формат для копирования:**
- Скопируйте текст выше
- В Google Sheets выделите ячейку A2
- Вставьте (Ctrl+V) - данные автоматически разместятся в колонках

### Master_Schedules (скопировать в лист Master_Schedules, начиная со строки 2)

```
1	1	1	0	09:00	18:00	13:00	14:00	TRUE	2026-02-09 10:00:00
2	1	1	1	09:00	18:00	13:00	14:00	TRUE	2026-02-09 10:00:00
3	1	1	2	09:00	18:00	13:00	14:00	TRUE	2026-02-09 10:00:00
4	1	1	3	09:00	18:00	13:00	14:00	TRUE	2026-02-09 10:00:00
5	1	1	4	09:00	18:00	13:00	14:00	TRUE	2026-02-09 10:00:00
6	2	1	0	10:00	19:00	14:00	15:00	TRUE	2026-02-09 10:00:00
7	2	1	1	10:00	19:00	14:00	15:00	TRUE	2026-02-09 10:00:00
8	2	1	2	10:00	19:00	14:00	15:00	TRUE	2026-02-09 10:00:00
9	2	1	3	10:00	19:00	14:00	15:00	TRUE	2026-02-09 10:00:00
10	2	1	4	10:00	19:00	14:00	15:00	TRUE	2026-02-09 10:00:00
```

**Расшифровка данных:**
- Мастер 1 (Анна): работает Пн-Пт 09:00-18:00, перерыв 13:00-14:00
- Мастер 2 (Мария): работает Пн-Пт 10:00-19:00, перерыв 14:00-15:00
- day_of_week: 0=Понедельник, 1=Вторник, 2=Среда, 3=Четверг, 4=Пятница

---

## Проверка

После добавления данных проверьте:

1. **Лист Services:**
   - 4 строки данных (услуги)
   - 12 колонок
   - Все значения заполнены корректно

2. **Лист Master_Schedules:**
   - 10 строк данных (графики для 2 мастеров)
   - 10 колонок
   - day_of_week от 0 до 4 (Пн-Пт)

3. **Лист Bookings:**
   - Новые колонки добавлены в конец
   - Существующие данные не повреждены

4. **Лист Masters:**
   - Новые колонки добавлены
   - Существующие строки заполнены значениями studio_id=1, active=TRUE

---

## Готово!

После выполнения всех шагов можно переходить к созданию новых workflows (booking_core_v1_v2 и booking_telegram_v5_v2).
