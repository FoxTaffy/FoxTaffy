-- Slug с дефисами по краям. Старый адрес перенаправляет nginx.
UPDATE cons SET slug = 'i-luv-it' WHERE slug = '-i-luv-it-';
