use rand::rngs::OsRng;
use rand::Rng;
use serde::{Deserialize, Serialize};

#[derive(Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PasswordOptions {
    pub length: u32,
    pub uppercase: bool,
    pub lowercase: bool,
    pub digits: bool,
    pub symbols: bool,
    pub exclude_ambiguous: bool,
    pub custom_chars: Option<String>,
}

#[derive(Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PassphraseOptions {
    pub word_count: u32,
    pub separator: String,
    pub capitalize: bool,
}

const UPPER: &[u8] = b"ABCDEFGHJKLMNPQRSTUVWXYZ"; // Excludes I, O
const LOWER: &[u8] = b"abcdefghijkmnopqrstuvwxyz"; // Excludes l
const NUMS: &[u8] = b"23456789"; // Excludes 0, 1
const SYMS: &[u8] = b"!@#$%^&*()_+-=[]{}|;:,.<>?";

const AMBIGUOUS: &[u8] = b"IOl01";

const WORDLIST: &[&str] = &[
    "acid", "back", "cage", "dark", "echo", "face", "gear", "hope", "iron", "joke",
    "kept", "leaf", "maze", "node", "open", "palm", "quiz", "race", "safe", "tide",
    "unit", "vast", "wave", "yard", "zeal", "alpha", "bravo", "catch", "delta", "eagle",
    "frost", "grape", "habit", "index", "joint", "knack", "lemon", "modal", "night", "ocean",
    "pilot", "query", "river", "stone", "train", "under", "vocal", "watch", "xenon", "yield",
];

pub fn generate_password(opts: &PasswordOptions) -> String {
    let mut charset = Vec::new();
    if opts.uppercase { charset.extend_from_slice(UPPER); }
    if opts.lowercase { charset.extend_from_slice(LOWER); }
    if opts.digits { charset.extend_from_slice(NUMS); }
    if opts.symbols { charset.extend_from_slice(SYMS); }
    if let Some(ref custom) = opts.custom_chars {
        charset.extend_from_slice(custom.as_bytes());
    }

    if opts.exclude_ambiguous {
        charset.retain(|c| !AMBIGUOUS.contains(c));
    }

    if charset.is_empty() {
        charset.extend_from_slice(LOWER);
    }

    let mut rng = OsRng;
    (0..opts.length)
        .map(|_| {
            let idx = rng.gen_range(0..charset.len());
            charset[idx] as char
        })
        .collect()
}

pub fn generate_passphrase(opts: &PassphraseOptions) -> String {
    let mut rng = OsRng;
    let mut words = Vec::new();
    
    for _ in 0..opts.word_count {
        let idx = rng.gen_range(0..WORDLIST.len());
        let mut word = WORDLIST[idx].to_string();
        if opts.capitalize {
            if let Some(first) = word.get_mut(0..1) {
                first.make_ascii_uppercase();
            }
        }
        words.push(word);
    }

    words.join(&opts.separator)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_password_generation() {
        let opts = PasswordOptions {
            length: 16,
            uppercase: true,
            lowercase: true,
            digits: true,
            symbols: true,
            exclude_ambiguous: true,
            custom_chars: None,
        };
        let pwd = generate_password(&opts);
        assert_eq!(pwd.len(), 16);
        assert!(!pwd.contains('0'));
        assert!(!pwd.contains('l'));
    }

    #[test]
    fn test_passphrase_generation() {
        let opts = PassphraseOptions {
            word_count: 4,
            separator: "-".to_string(),
            capitalize: true,
        };
        let phrase = generate_passphrase(&opts);
        let segments: Vec<&str> = phrase.split('-').collect();
        assert_eq!(segments.len(), 4);
        assert!(segments[0].chars().next().unwrap().is_uppercase());
    }
}
