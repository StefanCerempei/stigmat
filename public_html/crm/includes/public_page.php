<?php
/**
 * Pagină publică simplă (confirmare / eroare comandă) în același stil ca comanda.html.
 * Așteaptă variabilele $title, $heading și $body (HTML deja escapat).
 */
?>
<!DOCTYPE html>
<html lang="ro">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex">
  <title><?= e($title) ?></title>
  <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700&display=swap" rel="stylesheet">
  <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;700&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { font-family: 'Outfit', sans-serif; background: #e7e2eb; height: 100%; }
    .container { max-width: 1100px; min-height: 90vh; margin: 5vh auto; display: flex; background: white; border-radius: 20px; box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1); overflow: hidden; }
    .sidebar { width: 40%; background: #ffffff; display: flex; flex-direction: column; justify-content: center; align-items: center; padding: 2rem; }
    .sidebar img { width: 80%; max-width: 300px; object-fit: cover; box-shadow: 15px 15px 30px rgba(0, 0, 0, 0.3); }
    .form-section { width: 60%; background: #fff4f7; padding: 2rem; display: flex; flex-direction: column; justify-content: center; text-align: center; }
    .form-section h2 { color: #4c2c40; margin-bottom: 1.5rem; }
    .form-section p { margin: 0 auto 1rem; max-width: 460px; line-height: 1.6; }
    .order-number { background: #f8e8ee; padding: 1rem; border-radius: 10px; }
    .errors { list-style: none; margin: 0 auto 1rem; max-width: 460px; color: #c0392b; }
    .errors li { margin-bottom: 0.5rem; }
    .form-footer { display: flex; justify-content: center; margin-top: 2rem; }
    .btn-next { display: inline-block; padding: 0.75rem 2rem; border: none; border-radius: 10px; font: inherit; font-size: 1rem; cursor: pointer; min-width: 150px; background: #2e294e; color: white; text-decoration: none; }
    @media (max-width: 900px) {
      .container { flex-direction: column; margin: 1rem auto; min-height: auto; }
      .sidebar, .form-section { width: 100%; padding: 1.5rem; }
      .sidebar img { width: 60%; }
    }
    @media (max-width: 480px) {
      .container { margin: 0; border-radius: 0; }
      .sidebar img { width: 80%; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="sidebar"><img src="coperta3.png" alt="Carte"></div>
    <div class="form-section">
      <h2><?= e($heading) ?></h2>
      <?= $body ?>
    </div>
  </div>
</body>
</html>
