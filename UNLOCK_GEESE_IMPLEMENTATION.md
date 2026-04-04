# Unlock Egg & Geese Logic Implementation

## Summary

Added complete unlock egg and geese logic to the Hack Hack Goose app. Users can now:

1. Redeem eggs and see points breakdown (base + 2x bonus)
2. Submit reviews to unlock their geese
3. View unlocked geese on their profile

## Changes Made

### 1. Review Page (`app/(tabs)/review.tsx`)

**Added:**

- Points display section showing:
  - Base points from egg redemption
  - 2x bonus multiplier explanation
  - Total points user will earn
- Fetches egg unlock data to display actual earned points
- Submits review via `submit_review` RPC
- Creates goose via `create_goose_from_review` RPC
- Success message includes point breakdown

**Key Features:**

- Beautiful points breakdown UI with yellow accent color
- Info alert explaining 2x multiplier
- ScrollView for better mobile UX
- Automatic goose creation after review submission

### 2. Profile Page (`app/(tabs)/profile.tsx`)

**Updated from mock data to live database:**

- Fetches user profile data (display_name, total_points)
- Counts unlocked eggs
- Counts friendships
- Fetches geese from gallery in order
- Displays user's actual geese collection
- Empty state when no geese unlocked yet

**Key Features:**

- Uses `useFocusEffect` to refresh data when profile page is opened
- Fetches from multiple tables: users, egg_unlocks, friendships, gallery, geese, eggs
- Maps theme to rarity (Coffee→rare, Food→epic, Mystery→legendary, etc.)
- Dynamic badge showing "X / 150 Collected"
- Graceful empty state

### 3. Database Function (`supabase/create_goose_function.sql`)

**New RPC Function:**

- `create_goose_from_review(p_user_id, p_egg_id, p_asset_url)`
- Creates goose record after review submission
- Validates egg_unlock exists
- Automatically triggers `auto_add_to_gallery` trigger
- Handles conflicts (prevents duplicate geese)

**RLS Policy:**

- Added insert policy for geese table so users can create their own geese

## Database Schema Requirements

The existing schema already includes:

- `egg_unlocks` table - Tracks which eggs users have unlocked
- `geese` table - Stores individual goose records
- `gallery` table - Displays ordered geese collection
- `auto_add_to_gallery` trigger - Automatically adds geese to gallery
- `submit_review` RPC - Awards bonus points for reviews

## How The Flow Works

1. **User redeems egg on map** → `unlock_egg` awards base points
2. **Navigates to review page** → Shows `{basePoints} + {basePoints}` bonus
3. **Submits review** →
   - `submit_review` RPC doubles points
   - `create_goose_from_review` RPC creates goose
   - `auto_add_to_gallery` trigger adds to gallery automatically
4. **User checks profile** →
   - Sees updated points total
   - Sees new goose in gallery

## Setup Instructions

1. **Run the SQL file in Supabase:**

   ```bash
   # In Supabase SQL Editor, copy/paste content from:
   supabase/create_goose_function.sql
   ```

2. **That's it!** The app is ready to use.

## Testing the Feature

1. **Map Screen:** Find and redeem an egg
2. **Review Screen:**
   - Verify point breakdown displays correctly
   - Enter a rating (1-5 stars)
   - Add optional review text
   - Submit review
   - Success message shows total points earned
3. **Profile Screen:**
   - See updated points total
   - See new goose in gallery with rarity badge
   - Unlock more eggs to expand collection

## Notes

- Geese are automatically added to user's gallery via trigger
- Each user can have one goose per egg
- Rarity is determined by egg's `goose_theme`
- Gallery is ordered by `display_order` (currently insertion order)
- Empty state shows helpful message when no geese collected yet
