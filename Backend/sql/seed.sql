-- ============================================================================
-- Seed Data for Student and Course Management System
-- Safe to run multiple times (idempotent via ON CONFLICT DO NOTHING)
-- ============================================================================

INSERT INTO courses (course_name, course_code, course_duration, description)
VALUES
    ('Computer Science', 'CS101', 48, 'Core algorithms, operating systems, distributed systems, and software architecture.'),
    ('Data Science', 'DS101', 36, 'Statistical modeling, machine learning pipelines, and large-scale data engineering.'),
    ('Information Technology', 'IT101', 36, 'Enterprise cloud infrastructure, networking, cybersecurity, and database systems.'),
    ('Artificial Intelligence', 'AI101', 24, 'Deep learning, natural language processing, computer vision, and generative AI.'),
    ('Full-Stack Web Engineering', 'WD101', 12, 'Modern frontend frameworks, RESTful APIs, relational databases, and DevOps.')
ON CONFLICT (course_code) DO NOTHING;

INSERT INTO students (first_name, last_name, email, phone, course_id)
SELECT v.first_name, v.last_name, v.email, v.phone, c.course_id
FROM (
    VALUES
        ('Aarav', 'Sharma', 'aarav@example.com', '9876543210', 'CS101'),
        ('Ananya', 'Patil', 'ananya@example.com', '9876543211', 'DS101'),
        ('Rohan', 'Verma', 'rohan@example.com', '9876543212', 'CS101'),
        ('Meera', 'Kulkarni', 'meera@example.com', '9876543213', 'AI101'),
        ('Kabir', 'Mehta', 'kabir@example.com', '9876543214', 'IT101'),
        ('Priya', 'Nair', 'priya@example.com', '9876543215', 'WD101')
) AS v(first_name, last_name, email, phone, course_code)
JOIN courses c ON c.course_code = v.course_code
ON CONFLICT (email) DO NOTHING;
