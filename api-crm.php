<?php
session_start();
if (empty($_SESSION['asesor'])) {
    http_response_code(401);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'sin_sesion', 'mensaje' => 'Inicia sesión primero.']);
    exit;
}

require_once __DIR__ . '/../crm/api.php';

$accion = (string) ($_GET['accion'] ?? '');
$metodo = (string) ($_SERVER['REQUEST_METHOD'] ?? 'GET');
$token  = envValor('CRM_API_TOKEN');

$resultado = crmApiManejar(
    $accion,
    $metodo,
    $_GET,
    $metodo === 'POST' ? crmApiLeerCuerpo() : [],
    $token !== '' ? 'Bearer ' . $token : ''
);

http_response_code($resultado['http']);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
echo json_encode($resultado['body'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);