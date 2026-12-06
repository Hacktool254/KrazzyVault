use aes_gcm::{
    aead::{Aead, KeyInit},
    Aes256Gcm, Nonce,
};
use argon2::{
    Argon2, Params,
};
use rand::rngs::OsRng;
use rand::RngCore;
use zeroize::{Zeroize, ZeroizeOnDrop};

pub type Result<T> = std::result::Result<T, EncryptionError>;

#[derive(Debug, thiserror::Error)]
pub enum EncryptionError {
    #[error("Encryption failure")]
    EncryptionFailed,
    #[error("Decryption failure")]
    DecryptionFailed,
    #[error("Key derivation failure")]
    KeyDerivationFailed,
    #[error("Invalid nonce length")]
    InvalidNonce,
}

/// Argon2id parameters as per TechStack §6.2
const ARGON2_MEM_LIMIT: u32 = 65536; // 64MB
const ARGON2_ITERATIONS: u32 = 3;
const ARGON2_PARALLELISM: u32 = 4;

/// Derived key container that zeroizes on drop
#[derive(Clone, Zeroize, ZeroizeOnDrop)]
pub struct SecretKey(pub [u8; 32]);

/// Derives a 256-bit key from a password and salt using Argon2id.
pub fn derive_key(password: &str, salt: &[u8]) -> Result<SecretKey> {
    let params = Params::new(ARGON2_MEM_LIMIT, ARGON2_ITERATIONS, ARGON2_PARALLELISM, None)
        .map_err(|_| EncryptionError::KeyDerivationFailed)?;
    
    let argon2 = Argon2::new(
        argon2::Algorithm::Argon2id,
        argon2::Version::V0x13,
        params,
    );

    let mut key = [0u8; 32];
    argon2
        .hash_password_into(password.as_bytes(), salt, &mut key)
        .map_err(|_| EncryptionError::KeyDerivationFailed)?;

    Ok(SecretKey(key))
}

/// Encrypts plaintext using AES-256-GCM with a fresh random nonce.
/// Returns [nonce (12 bytes) || ciphertext]
pub fn encrypt(key: &[u8; 32], plaintext: &[u8]) -> Result<Vec<u8>> {
    let cipher = Aes256Gcm::new_from_slice(key).map_err(|_| EncryptionError::EncryptionFailed)?;
    
    let mut nonce_bytes = [0u8; 12];
    OsRng.fill_bytes(&mut nonce_bytes);
    let nonce = Nonce::from_slice(&nonce_bytes);

    let ciphertext = cipher
        .encrypt(nonce, plaintext)
        .map_err(|_| EncryptionError::EncryptionFailed)?;

    let mut result = Vec::with_capacity(nonce_bytes.len() + ciphertext.len());
    result.extend_from_slice(&nonce_bytes);
    result.extend_from_slice(&ciphertext);

    Ok(result)
}

/// Decrypts ciphertext using AES-256-GCM.
/// Expects [nonce (12 bytes) || ciphertext]
pub fn decrypt(key: &[u8; 32], ciphertext: &[u8]) -> Result<Vec<u8>> {
    if ciphertext.len() < 12 {
        return Err(EncryptionError::InvalidNonce);
    }

    let cipher = Aes256Gcm::new_from_slice(key).map_err(|_| EncryptionError::DecryptionFailed)?;
    
    let (nonce_bytes, encrypted_data) = ciphertext.split_at(12);
    let nonce = Nonce::from_slice(nonce_bytes);

    let plaintext = cipher
        .decrypt(nonce, encrypted_data)
        .map_err(|_| EncryptionError::DecryptionFailed)?;

    Ok(plaintext)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_encryption_roundtrip() {
        let key = [0u8; 32];
        let plaintext = b"KrazzySecret";
        
        let encrypted = encrypt(&key, plaintext).expect("Encryption failed");
        assert_ne!(encrypted, plaintext);
        assert_eq!(encrypted.len(), 12 + plaintext.len() + 16); // 12b nonce + plaintext + 16b tag

        let decrypted = decrypt(&key, &encrypted).expect("Decryption failed");
        assert_eq!(decrypted, plaintext);
    }

    #[test]
    fn test_encryption_uniqueness() {
        let key = [0u8; 32];
        let plaintext = b"SameMessage";
        
        let enc1 = encrypt(&key, plaintext).unwrap();
        let enc2 = encrypt(&key, plaintext).unwrap();
        
        assert_ne!(enc1, enc2, "Nonces must be unique per call");
    }

    #[test]
    fn test_wrong_key_fails() {
        let key1 = [1u8; 32];
        let key2 = [2u8; 32];
        let plaintext = b"ProtectMe";
        
        let encrypted = encrypt(&key1, plaintext).unwrap();
        let result = decrypt(&key2, &encrypted);
        
        assert!(result.is_err(), "Decryption must fail with wrong key");
    }

    #[test]
    fn test_key_derivation() {
        let password = "CorrectHorseBatteryStaple";
        let salt = b"SaltyVaultSalt!!";
        
        let key1 = derive_key(password, salt).unwrap();
        let key2 = derive_key(password, salt).unwrap();
        
        assert_eq!(key1.0, key2.0, "Key derivation must be deterministic");
        
        let wrong_password = "WrongPassword";
        let key3 = derive_key(wrong_password, salt).unwrap();
        assert_ne!(key1.0, key3.0);
    }
}
