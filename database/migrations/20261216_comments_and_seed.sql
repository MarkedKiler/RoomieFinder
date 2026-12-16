-- Create shared comments table for room listings and roommate posts
CREATE TABLE IF NOT EXISTS public.comments (
  id SERIAL PRIMARY KEY,
  target_type VARCHAR(20) NOT NULL CHECK (target_type IN ('room', 'roommate')),
  target_id INTEGER NOT NULL CHECK (target_id > 0),
  user_id INTEGER NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (LENGTH(TRIM(content)) > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_comments_target
  ON public.comments (target_type, target_id, created_at DESC);

-- Seed sample comments for initial room listings and roommate posts (only if empty)
DO $$
DECLARE
  u1 INTEGER;
  u2 INTEGER;
  u3 INTEGER;
  r_ids INTEGER[];
  rm_ids INTEGER[];
BEGIN
  IF EXISTS (SELECT 1 FROM public.comments LIMIT 1) THEN
    RETURN;
  END IF;

  SELECT id INTO u1 FROM public.users ORDER BY id ASC OFFSET 51 LIMIT 1;
  SELECT id INTO u2 FROM public.users ORDER BY id ASC OFFSET 52 LIMIT 1;
  SELECT id INTO u3 FROM public.users ORDER BY id ASC OFFSET 53 LIMIT 1;

  IF u1 IS NULL THEN
    SELECT id INTO u1 FROM public.users ORDER BY id ASC LIMIT 1;
  END IF;
  u2 := COALESCE(u2, u1);
  u3 := COALESCE(u3, u1);

  SELECT ARRAY(SELECT id FROM public.rooms ORDER BY id DESC LIMIT 3) INTO r_ids;
  IF array_length(r_ids, 1) >= 1 THEN
    INSERT INTO public.comments (target_type, target_id, user_id, content) VALUES
      ('room', r_ids[1], u1, 'Phòng nhìn sạch sẽ và thoáng quá, cho mình hỏi tiền điện nước tính giá dân hay giá dịch vụ ạ?'),
      ('room', r_ids[1], u2, 'Khu này gần bến xe buýt, an ninh khá ổn. Cuối tuần mình qua xem phòng trực tiếp được không?');
  END IF;
  IF array_length(r_ids, 1) >= 2 THEN
    INSERT INTO public.comments (target_type, target_id, user_id, content) VALUES
      ('room', r_ids[2], u3, 'Phòng có chỗ để xe máy miễn phí và giờ giấc tự do không ạ?');
  END IF;
  IF array_length(r_ids, 1) >= 3 THEN
    INSERT INTO public.comments (target_type, target_id, user_id, content) VALUES
      ('room', r_ids[3], u1, 'Giá hợp lý quá, mình đang tìm phòng khu vực này để chuyển vào đầu tháng tới.');
  END IF;

  SELECT ARRAY(SELECT id FROM public.roommate_posts ORDER BY id DESC LIMIT 3) INTO rm_ids;
  IF array_length(rm_ids, 1) >= 1 THEN
    INSERT INTO public.comments (target_type, target_id, user_id, content) VALUES
      ('roommate', rm_ids[1], u2, 'Chào bạn, mình cũng đang tìm bạn ở ghép khu vực này, mình đi làm văn phòng, sạch sẽ và ít nấu ăn.'),
      ('roommate', rm_ids[1], u3, 'Mình vừa nhắn qua Zalo cho bạn rồi nhé, check tin nhắn giúp mình nha!');
  END IF;
  IF array_length(rm_ids, 1) >= 2 THEN
    INSERT INTO public.comments (target_type, target_id, user_id, content) VALUES
      ('roommate', rm_ids[2], u1, 'Ngân sách này chia đôi tiền phòng ổn lắm, bạn còn tìm người không ạ?');
  END IF;
END $$;
