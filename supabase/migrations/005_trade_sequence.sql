-- Add monotonic sequence number to trades for correct display ordering.
-- Trades within the same atomic match get the same created_at timestamp,
-- but seq increments for each fill in the loop, preserving execution order.

CREATE SEQUENCE IF NOT EXISTS trade_seq START 1;
ALTER TABLE trades ADD COLUMN IF NOT EXISTS seq BIGINT NOT NULL DEFAULT nextval('trade_seq');
