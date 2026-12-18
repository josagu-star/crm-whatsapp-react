<?php
session_start();
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

// Lista inicial de asesores (luego puedes validarlo contra tu tabla de SQL Server)
$ASESORES = [
    'jose' => ['id' => '1', 'nombre' => 'demo1', 'clave' => 'xxxxxx'],
    'laura' => ['id' => '2', 'nombre' => 'demo2', 'clave' => 'xxxxxxxx'],
];

$accion = (string) ($_GET['accion'] ?? '');
$metodo = (string) ($_SERVER['REQUEST_METHOD'] ?? 'GET');

if ($accion === 'yo') {
    if (empty($_SESSION['asesor'])) {
        http_response_code(401);
        echo json_encode(['ok' => false, 'mensaje' => 'Sin sesión']);
        exit;
    }
    echo json_encode(['ok' => true, 'usuario' => $_SESSION['asesor']], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($accion === 'login' && $metodo === 'POST') {
    $datos = json_decode((string) file_get_contents('php://input'), true);
    $usuario = strtolower(trim((string) ($datos['usuario'] ?? '')));
    $clave = (string) ($datos['clave'] ?? '');

    if (!isset($ASESORES[$usuario]) || !hash_equals($ASESORES[$usuario]['clave'], $clave)) {
        http_response_code(401);
        echo json_encode(['ok' => false, 'mensaje' => 'Usuario o contraseña incorrectos.'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    session_regenerate_id(true);
    $_SESSION['asesor'] = [
        'id' => $ASESORES[$usuario]['id'],
        'nombre' => $ASESORES[$usuario]['nombre'],
    ];
    echo json_encode(['ok' => true, 'usuario' => $_SESSION['asesor']], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($accion === 'logout' && $metodo === 'POST') {
    $_SESSION = [];
    session_destroy();
    echo json_encode(['ok' => true]);
    exit;
}

http_response_code(400);
echo json_encode(['ok' => false, 'mensaje' => 'Acción inválida']);