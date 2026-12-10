/**
 * Точка Проточки | Коломна — отправка заявок с сайта на почту без базы данных.
 *
 * Инструкция по установке:
 * 1. Откройте https://script.google.com/ и нажмите «Новый проект».
 * 2. Замените всё содержимое файла на этот код и укажите ваш email в RECIPIENT_EMAIL ниже.
 * 3. Нажмите «Начать развёртывание» → «Новое развёртывание» → тип «Веб-приложение»:
 *    - Описание: Точка Проточки — запись
 *    - Запуск от имени: Меня (ваш Google-аккаунт)
 *    - У кого есть доступ: Все (Anyone)
 * 4. Нажмите «Развернуть», разрешите доступ к отправке почты (Дополнительные настройки → Перейти)
 *    и скопируйте полученную ссылку вида https://script.google.com/macros/s/.../exec
 */

const RECIPIENT_EMAIL = 'ВАША_ПОЧТА@example.com';

function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, service: 'tochka-protochki-booking' }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const data = JSON.parse(raw);

    // Защита от ботов (honeypot)
    if (data.website) {
      return jsonResponse({ ok: true });
    }

    const name = String(data.name || '').trim();
    const phone = String(data.phone || '').trim();
    const date = String(data.date || '').trim();
    const time = String(data.time || '').trim();
    const partType = String(data.partType || '').trim();
    const discSize = String(data.discSize || '').trim();
    const quantity = String(data.quantity || '').trim();
    const estimate = String(data.estimate || '').trim();
    const comment = String(data.comment || '').trim();

    if (!name || !phone || !date || !time || !partType) {
      return jsonResponse({ ok: false, error: 'Не заполнены обязательные поля' });
    }

    const partLabel = partType === 'drums' ? 'Барабаны' : 'Тормозные диски';
    const subject = 'Новая заявка — Точка Проточки: ' + partLabel + ' (' + quantity + ' шт), ' + date + ' в ' + time;

    const lines = [
      'Новая запись с сайта Точка Проточки (Коломна)',
      '============================================',
      'Имя: ' + name,
      'Телефон: ' + phone,
      '',
      'Желаемая дата: ' + date,
      'Удобное время: ' + time + ' (согласовать по телефону)',
      '',
      'Тип детали: ' + partLabel
    ];

    if (partType !== 'drums' && discSize) {
      lines.push('Размер диска: ' + discSize);
    }

    lines.push('Количество: ' + quantity + ' шт');

    if (estimate) {
      lines.push('Ориентировочная стоимость: ' + estimate);
    }

    if (comment) {
      lines.push('Комментарий / авто: ' + comment);
    }

    lines.push('');
    lines.push('Клиент подтвердил: привезёт уже снятые детали.');

    MailApp.sendEmail({
      to: RECIPIENT_EMAIL,
      subject: subject,
      body: lines.join('\n')
    });

    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse({ ok: false, error: err && err.message ? err.message : 'Ошибка сервера' });
  }
}

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
