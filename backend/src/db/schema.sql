-- One immutable row per optimization run. Each row keeps the listing exactly as it was
-- fetched next to the copy generated from it, so any past run can be shown as it happened.
CREATE TABLE IF NOT EXISTS listing_optimizations (
  id                    BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  asin                  CHAR(10)        NOT NULL COMMENT 'ASIN the user asked for',
  served_asin           CHAR(10)        NOT NULL COMMENT 'ASIN Amazon returned; differs when it swaps in another variant',
  marketplace           VARCHAR(32)     NOT NULL COMMENT 'Store the listing came from, e.g. amazon.com',

  brand                 VARCHAR(255)    NULL,
  category              VARCHAR(512)    NULL,
  image_url             VARCHAR(1024)   NULL,
  product_attributes    JSON            NOT NULL,

  original_title        VARCHAR(1000)   NOT NULL,
  original_bullets      JSON            NOT NULL,
  original_description  MEDIUMTEXT      NOT NULL,

  optimized_title       VARCHAR(1000)   NOT NULL,
  optimized_bullets     JSON            NOT NULL,
  optimized_description MEDIUMTEXT      NOT NULL,
  suggested_keywords    JSON            NOT NULL,

  llm_model             VARCHAR(64)     NOT NULL,
  created_at            TIMESTAMP(3)    NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

  PRIMARY KEY (id),
  -- Serves the history query (filter by ASIN, newest first) without a sort
  KEY idx_asin_history (asin, created_at DESC, id DESC),
  CONSTRAINT chk_keyword_count CHECK (JSON_LENGTH(suggested_keywords) BETWEEN 3 AND 5)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;
