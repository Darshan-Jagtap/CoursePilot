-- ============================================================================
-- PostgreSQL Stored Functions for Student & Course Management
-- ============================================================================

-- 1. Register a new student with initial course enrollment
CREATE OR REPLACE FUNCTION register_student(
    p_first_name VARCHAR,
    p_last_name VARCHAR,
    p_email VARCHAR,
    p_phone VARCHAR,
    p_course_id INTEGER
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_course_exists BOOLEAN;
    v_student_id INTEGER;
BEGIN
    SELECT EXISTS(SELECT 1 FROM courses WHERE course_id = p_course_id)
    INTO v_course_exists;

    IF NOT v_course_exists THEN
        RAISE EXCEPTION 'Selected course does not exist'
            USING ERRCODE = 'P0002';
    END IF;

    INSERT INTO students (first_name, last_name, email, phone, course_id)
    VALUES (
        TRIM(p_first_name),
        TRIM(p_last_name),
        LOWER(TRIM(p_email)),
        NULLIF(TRIM(COALESCE(p_phone, '')), ''),
        p_course_id
    )
    RETURNING student_id INTO v_student_id;

    INSERT INTO enrollments (student_id, course_id)
    VALUES (v_student_id, p_course_id)
    ON CONFLICT (student_id, course_id) DO NOTHING;

    RETURN v_student_id;
END;
$$;

-- 2. Update student details and primary course safely
CREATE OR REPLACE FUNCTION update_student_with_course(
    p_student_id INTEGER,
    p_first_name VARCHAR,
    p_last_name VARCHAR,
    p_email VARCHAR,
    p_phone VARCHAR,
    p_course_id INTEGER
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_course_exists BOOLEAN;
    v_updated_id INTEGER;
BEGIN
    IF p_course_id IS NOT NULL THEN
        SELECT EXISTS(SELECT 1 FROM courses WHERE course_id = p_course_id)
        INTO v_course_exists;

        IF NOT v_course_exists THEN
            RAISE EXCEPTION 'Selected course does not exist'
                USING ERRCODE = 'P0002';
        END IF;
    END IF;

    UPDATE students
    SET first_name = TRIM(p_first_name),
        last_name = TRIM(p_last_name),
        email = LOWER(TRIM(p_email)),
        phone = NULLIF(TRIM(COALESCE(p_phone, '')), ''),
        course_id = p_course_id,
        updated_at = CURRENT_TIMESTAMP
    WHERE student_id = p_student_id
    RETURNING student_id INTO v_updated_id;

    IF v_updated_id IS NULL THEN
        RAISE EXCEPTION 'Student not found'
            USING ERRCODE = 'P0002';
    END IF;

    IF p_course_id IS NOT NULL THEN
        INSERT INTO enrollments (student_id, course_id)
        VALUES (p_student_id, p_course_id)
        ON CONFLICT (student_id, course_id) DO NOTHING;
    END IF;

    RETURN v_updated_id;
END;
$$;

-- 3. Enroll a student into an additional course (multi-course support)
CREATE OR REPLACE FUNCTION enroll_student_in_course(
    p_student_id INTEGER,
    p_course_id INTEGER
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_enrollment_id INTEGER;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM students WHERE student_id = p_student_id) THEN
        RAISE EXCEPTION 'Student not found' USING ERRCODE = 'P0002';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM courses WHERE course_id = p_course_id) THEN
        RAISE EXCEPTION 'Selected course does not exist' USING ERRCODE = 'P0002';
    END IF;

    INSERT INTO enrollments (student_id, course_id)
    VALUES (p_student_id, p_course_id)
    RETURNING enrollment_id INTO v_enrollment_id;

    UPDATE students
    SET course_id = COALESCE(course_id, p_course_id),
        updated_at = CURRENT_TIMESTAMP
    WHERE student_id = p_student_id;

    RETURN v_enrollment_id;
END;
$$;

-- 4. Delete student with configurable course-association handling
CREATE OR REPLACE FUNCTION delete_student_with_policy(
    p_student_id INTEGER,
    p_restrict_enrolled BOOLEAN DEFAULT FALSE
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_enrollment_count INTEGER;
    v_deleted_id INTEGER;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM students WHERE student_id = p_student_id) THEN
        RAISE EXCEPTION 'Student not found'
            USING ERRCODE = 'P0002';
    END IF;

    SELECT COUNT(*) INTO v_enrollment_count
    FROM enrollments
    WHERE student_id = p_student_id;

    IF p_restrict_enrolled AND v_enrollment_count > 0 THEN
        RAISE EXCEPTION 'Cannot delete student while enrolled in % active course(s)', v_enrollment_count
            USING ERRCODE = 'P0001';
    END IF;

    DELETE FROM students
    WHERE student_id = p_student_id
    RETURNING student_id INTO v_deleted_id;

    RETURN v_deleted_id;
END;
$$;
