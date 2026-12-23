```mermaid
erDiagram

        processing_status {
            pending pending
processing processing
ready ready
failed failed
        }
    


        word_status {
            unknown unknown
learning learning
known known
ignored ignored
        }
    


        status_source {
            manual manual
placement placement
save save
        }
    


        card_state {
            new new
learning learning
review review
relearning relearning
        }
    


        sense_source {
            ai ai
user user
        }
    
  "users" {
    String id "🗝️"
    String firebase_uid "🔒"
    String email "🔒"
    String display_name "❓"
    String native_language 
    String learning_language 
    String ui_language 
    Int placement_rank "❓"
    DateTime onboarded_at "❓"
    Json preferences 
    DateTime created_at 
    }
  

  "videos" {
    String id "🗝️"
    String user_id "🔍"
    String youtube_video_id "🔍"
    String title 
    String channel_name "❓"
    Int duration_ms "❓"
    String language 
    DateTime created_at 
    }
  

  "tracks" {
    String id "🗝️"
    String video_id "🔍"
    String youtube_track_id "🔍"
    String language 
    Boolean is_auto_captions 
    Bytes raw_json3 
    String content_hash "🔍"
    Int processing_version "🔍"
    Int analysis_version 
    ProcessingStatus status 
    Int progress 
    String error_code "❓"
    Json normalisation "❓"
    DateTime created_at 
    DateTime processed_at "❓"
    }
  

  "lines" {
    String id "🗝️"
    String track_id "🔍"
    Int index "🔍"
    Int start_ms 
    Int end_ms 
    String text 
    String raw_text 
    Json words 
    String lemmas "🔍"
    }
  

  "track_translations" {
    String id "🗝️"
    String track_id "🔍"
    String language "🔍"
    ProcessingStatus status 
    Int progress 
    String error_code "❓"
    DateTime created_at 
    }
  

  "line_translations" {
    String translation_id 
    String line_id "🔍"
    String text 
    }
  

  "video_lemma_counts" {
    String video_id 
    String lemma "🗝️"
    Int count 
    }
  

  "blocked_videos" {
    String youtube_video_id "🗝️"
    String reason "❓"
    DateTime created_at 
    }
  

  "deletion_log" {
    String user_id "🗝️"
    DateTime deleted_at 
    }
  

  "sign_in_deletions" {
    String firebase_uid "🗝️"
    Int attempts 
    String last_error "❓"
    DateTime next_attempt_at "🔍"
    DateTime created_at 
    }
  

  "vocabulary_words" {
    String id "🗝️"
    String user_id "🔍"
    String language "🔍"
    String lemma "🔍"
    WordStatus status 
    StatusSource status_source 
    DateTime saved_at "❓ 🔍"
    DateTime added_at "❓ 🔍"
    String own_translation "❓"
    Json sense_translations 
    String note "❓"
    DateTime created_at 
    DateTime updated_at 
    }
  

  "connections" {
    String id "🗝️"
    String word_id "🔍"
    String video_id "❓ 🔍"
    String line_id "❓ 🔍"
    String next_line_id "❓"
    String youtube_video_id 
    String video_title 
    Int start_ms 
    Int end_ms 
    String sentence 
    String translation "❓"
    String pos "❓"
    Json meaning "❓"
    Json grammar 
    DateTime created_at 
    }
  

  "saved_lines" {
    String id "🗝️"
    String user_id "🔍"
    String video_id "🔍"
    String line_id "❓ 🔍"
    Int start_ms 
    Int end_ms 
    String text 
    String translation "❓"
    DateTime created_at 
    }
  

  "decks" {
    String id "🗝️"
    String user_id "🔍"
    String name "🔍"
    String description "❓"
    String icon "❓"
    String color "❓"
    Json card_layout "❓"
    DateTime created_at 
    }
  

  "deck_words" {
    String deck_id 
    String word_id "🔍"
    DateTime added_at 
    }
  

  "cards" {
    String id "🗝️"
    String word_id "🔒"
    DateTime due 
    Float stability 
    Float difficulty 
    Int scheduled_days 
    Int learning_steps 
    Int reps 
    Int lapses 
    CardState state 
    DateTime last_review "❓"
    String front_connection_id "❓"
    Int known_hint_after "❓"
    DateTime created_at 
    }
  

  "review_logs" {
    String id "🗝️"
    String card_id "🔍"
    Int rating 
    Json state_before 
    DateTime reviewed_at 
    Int duration_ms "❓"
    }
  

  "dictionary_entries" {
    Int id "🗝️"
    String language "🔍"
    String word "🔍"
    String word_lower "🔍"
    String pos 
    String gender "❓"
    String plural "❓"
    String flags 
    Json senses 
    Int sense_count 
    String ipa 
    String syllables 
    Json construction "❓"
    Json relations 
    }
  

  "thesaurus_terms" {
    Int id "🗝️"
    String language "🔍"
    Int synset "🔍"
    String word 
    String word_lower "🔍"
    String tags 
    }
  

  "dictionary_forms" {
    Int id "🗝️"
    String language "🔍"
    String form 
    String form_lower "🔍"
    String lemma "🔍"
    String pos 
    String tags 
    }
  

  "lemma_frequencies" {
    String language "🗝️"
    String word "🗝️"
    BigInt count 
    Int rank 
    }
  

  "gloss_translations" {
    String language "🗝️"
    String word "🗝️"
    String pos "🗝️"
    String gloss "🗝️"
    String target_language 
    String text 
    DateTime created_at 
    }
  

  "ai_word_entries" {
    String language "🗝️"
    String lemma "🗝️"
    String target_language 
    String pos "❓"
    String gender "❓"
    String gloss "❓"
    String parts 
    DateTime created_at 
    }
  

  "usage_notes" {
    String language "🗝️"
    String word "🗝️"
    String pos "🗝️"
    String gloss "🗝️"
    String target_language 
    String note "❓"
    DateTime created_at 
    }
  

  "sense_picks" {
    String id "🗝️"
    String user_id "🔍"
    String language "🔍"
    String lemma "🔍"
    String sentence_hash "🔍"
    String entry_word 
    String entry_pos 
    Int sense_index 
    String gloss "❓"
    SenseSource source 
    DateTime created_at 
    DateTime updated_at 
    }
  
    "videos" }o--|| "users" : "user"
    "tracks" |o--|| "processing_status" : "enum:status"
    "tracks" }o--|| "videos" : "video"
    "lines" }o--|| "tracks" : "track"
    "track_translations" |o--|| "processing_status" : "enum:status"
    "track_translations" }o--|| "tracks" : "track"
    "line_translations" }o--|| "track_translations" : "translation"
    "line_translations" }o--|| "lines" : "line"
    "video_lemma_counts" }o--|| "videos" : "video"
    "vocabulary_words" |o--|| "word_status" : "enum:status"
    "vocabulary_words" |o--|| "status_source" : "enum:status_source"
    "vocabulary_words" }o--|| "users" : "user"
    "connections" }o--|| "vocabulary_words" : "word"
    "connections" }o--|o "videos" : "video"
    "connections" }o--|o "lines" : "line"
    "connections" }o--|o "lines" : "nextLine"
    "saved_lines" }o--|| "users" : "user"
    "saved_lines" }o--|| "videos" : "video"
    "saved_lines" }o--|o "lines" : "line"
    "decks" }o--|| "users" : "user"
    "deck_words" }o--|| "decks" : "deck"
    "deck_words" }o--|| "vocabulary_words" : "word"
    "cards" |o--|| "card_state" : "enum:state"
    "cards" |o--|| "vocabulary_words" : "word"
    "cards" }o--|o "connections" : "frontConnection"
    "review_logs" }o--|| "cards" : "card"
    "sense_picks" |o--|| "sense_source" : "enum:source"
    "sense_picks" }o--|| "users" : "user"
```
