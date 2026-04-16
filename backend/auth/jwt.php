<?php
// /auth/jwt.php

/**
 * Classe utilitária para gerar e verificar tokens JWT sem dependências.
 */
class JWT {
    // ATENÇÃO: Troque esta chave em produção por algo seguro e armazene como variável de ambiente
    private static $secret = 'sua_chave_secreta_super_segura_aqui';

    /**
     * Codifica um payload em um JWT.
     */
    public static function encode($payload) {
        $header = json_encode(['typ' => 'JWT', 'alg' => 'HS256']);
        
        $base64UrlHeader = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($header));
        $base64UrlPayload = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode(json_encode($payload)));
        
        $signature = hash_hmac('sha256', $base64UrlHeader . "." . $base64UrlPayload, self::$secret, true);
        $base64UrlSignature = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($signature));
        
        return $base64UrlHeader . "." . $base64UrlPayload . "." . $base64UrlSignature;
    }

    /**
     * Decodifica um token e valida sua assinatura e expiração.
     */
    public static function decode($token) {
        $parts = explode('.', $token);
        if (count($parts) !== 3) {
            return false;
        }

        $header = $parts[0];
        $payload = $parts[1];
        $signatureProvided = $parts[2];

        $signatureExpected = hash_hmac('sha256', $header . "." . $payload, self::$secret, true);
        $base64UrlSignatureExpected = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($signatureExpected));

        if (hash_equals($base64UrlSignatureExpected, $signatureProvided)) {
            $payloadDecoded = json_decode(base64_decode(str_replace(['-', '_'], ['+', '/'], $payload)), true);
            
            // Verifica data de expiração (exp)
            if (isset($payloadDecoded['exp']) && $payloadDecoded['exp'] < time()) {
                return false; // Token expirado
            }
            return $payloadDecoded;
        }
        return false; // Assinatura inválida
    }
}
?>
