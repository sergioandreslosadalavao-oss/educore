<?php
// ============================================================
// RESPONSABILIDAD: gestionar la persistencia (leer y escribir)
// el archivo database.json
// ============================================================

/**
 * Lee el archivo database.json y devuelve su contenido como array.
 * Si el archivo no existe, devuelve un array vacío.
 */
function leerDB() {
    $ruta = __DIR__ . '/../data/database.json';

    if (!file_exists($ruta)) {
        return [];
    }

    $contenido = file_get_contents($ruta);
    $datos = json_decode($contenido, true);

    return $datos ?: [];
}

/**
 * Recibe un array y lo guarda en database.json con formato legible.
 */
function guardarDB($datos) {
    $ruta = __DIR__ . '/../data/database.json';

    $json = json_encode($datos, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    file_put_contents($ruta, $json);
}