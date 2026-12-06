use totp_rs::{Algorithm, TOTP, Secret};

#[derive(Debug, thiserror::Error)]
pub enum TotpError {
    #[error("Invalid secret")]
    InvalidSecret,
    #[error("Failed to generate token")]
    GenerationFailed,
}

pub fn generate_token(secret_str: &str) -> Result<String, TotpError> {
    // Secret can be Base32 (standard) or raw. We'll handle Base32.
    let secret = Secret::Encoded(secret_str.to_string())
        .to_bytes()
        .map_err(|_| TotpError::InvalidSecret)?;
    
    let totp = TOTP::new(
        Algorithm::SHA1,
        6,
        1,
        30,
        secret,
    ).map_err(|_| TotpError::GenerationFailed)?;

    totp.generate_current().map_err(|_| TotpError::GenerationFailed)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_totp_generation() {
        // Standard test vector: 32 chars Base32 = 20 bytes (ideal for SHA1)
        let secret = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";
        let token = generate_token(secret).expect("Failed to generate token");
        assert_eq!(token.len(), 6);
    }
}
