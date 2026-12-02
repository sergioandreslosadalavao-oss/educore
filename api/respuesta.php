<?php
// ============================================================
// RESPONSABILIDAD: enviar respuestas JSON al cliente
// ============================================================

/**
 * Envía una respuesta JSON con el código HTTP indicado.
 */
function responder($datos, $codigo = 200) {
    http_response_code($codigo);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
    exit;
}

/**
 * Atajo para enviar un error en formato JSON.
 */
function responderError($mensaje, $codigo = 400) {
    responder(['error' => $mensaje], $codigo);
}