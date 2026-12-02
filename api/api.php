<?php
// ============================================================
// RESPONSABILIDAD: recibir la petición, decidir qué hacer
// y delegar a las funciones correspondientes
// ============================================================

require 'persistencia.php';
require 'respuesta.php';

// ---------- 1. Leer datos de la petición ----------
$db      = leerDB();
$metodo  = $_SERVER['REQUEST_METHOD'];
$recurso = $_GET['recurso'] ?? null;
$id      = isset($_GET['id']) ? (int)$_GET['id'] : null;

// ---------- 2. Validar que el recurso exista ----------
$permitidos = ['programas', 'aprendices', 'instructores', 'cursos', 'matriculas', 'calificaciones'];

if (!in_array($recurso, $permitidos)) {
    responderError('Recurso no válido. Usa: ' . implode(' | ', $permitidos));
}

$items = $db[$recurso];

// ---------- 3. Ejecutar según el método HTTP ----------
switch ($metodo) {

    // ==================== GET ====================
    case 'GET':
        // Si viene ?id=1, devuelve ese registro
        if ($id !== null) {
            foreach ($items as $item) {
                if (is_numeric($item['id']) && (int)$item['id'] === $id) {
                    responder($item);
                }
            }
            responderError("No existe $recurso con id $id", 404);
        }

        // Si no viene id, devuelve todos
        responder($items);
        break;

    // ==================== POST ====================
    case 'POST':
        // Leer body (JSON o formulario)
        $datos = json_decode(file_get_contents('php://input'), true);
        if (!$datos) $datos = $_POST;

        if (empty($datos)) {
            responderError('Body vacío o inválido');
        }

        // Calcular el siguiente ID
        $maxId = 0;
        foreach ($items as $item) {
            $itemId = filter_var($item['id'], FILTER_VALIDATE_INT);
            if ($itemId !== false && $itemId > $maxId) $maxId = $itemId;
        }
        $datos['id'] = $maxId + 1;

        // Guardar
        $db[$recurso][] = $datos;
        guardarDB($db);

        responder([
            'mensaje' => "Creado en $recurso",
            'item'    => $datos
        ], 201);
        break;

    // ==================== PUT ====================
    case 'PUT':
        if ($id === null) {
            responderError('Falta el id');
        }

        $datos = json_decode(file_get_contents('php://input'), true);
        if (!$datos) {
            responderError('Body inválido');
        }

        $encontrado = false;

        foreach ($db[$recurso] as $i => $item) {
            if (is_numeric($item['id']) && (int)$item['id'] === $id) {
                // Mezclar datos viejos con nuevos
                $db[$recurso][$i] = array_merge($item, $datos);
                $db[$recurso][$i]['id'] = $id; // El ID nunca cambia
                $actualizado = $db[$recurso][$i];
                $encontrado = true;
                break;
            }
        }

        if (!$encontrado) {
            responderError("No existe $recurso con id $id", 404);
        }

        guardarDB($db);
        responder(['mensaje' => 'Actualizado', 'item' => $actualizado]);
        break;

    // ==================== PATCH ====================
    case 'PATCH':
        if ($id === null) {
            responderError('Falta el id');
        }

        $datos = json_decode(file_get_contents('php://input'), true);
        if (!$datos) {
            responderError('Body inválido');
        }

        $encontrado = false;

        foreach ($db[$recurso] as $i => $item) {
            if (is_numeric($item['id']) && (int)$item['id'] === $id) {
                $db[$recurso][$i] = array_merge($item, $datos);
                $db[$recurso][$i]['id'] = $item['id'];
                $actualizado = $db[$recurso][$i];
                $encontrado = true;
                break;
            }
        }

        if (!$encontrado) {
            responderError("No existe $recurso con id $id", 404);
        }

        guardarDB($db);
        responder(['mensaje' => 'Actualizado', 'item' => $actualizado]);
        break;

    // ==================== DELETE ====================
    case 'DELETE':
        if ($id === null) {
            responderError('Falta el id');
        }

        $nuevos = [];
        $encontrado = false;

        foreach ($items as $item) {
            if (is_numeric($item['id']) && (int)$item['id'] === $id) {
                $encontrado = true;
                continue; // Saltar este item = eliminarlo
            }
            $nuevos[] = $item;
        }

        if (!$encontrado) {
            responderError("No existe $recurso con id $id", 404);
        }

        $db[$recurso] = $nuevos;
        guardarDB($db);
        responder(['mensaje' => "Eliminado de $recurso con id $id"]);
        break;

    // ==================== OTRO MÉTODO ====================
    default:
        responderError('Método no permitido', 405);
}