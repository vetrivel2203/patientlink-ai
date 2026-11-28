"""Synthetic multi-hospital dataset generator and SQLite seeder.

All records are 100% synthetic and constructed solely for academic demonstration
of privacy-preserving patient record linkage.
"""

from datetime import datetime, timezone
import random
from database.db import get_connection, init_db


HOSPITALS = [
    ("H1", "Hospital A — Metro General (Synthetic)"),
    ("H2", "Hospital B — District Care (Synthetic)"),
    ("H3", "Hospital C — Community Clinic (Synthetic)"),
]

# Base synthetic entities (deliberately includes Anitha Kumar from Scene 1 + realistic variants)
SYNTHETIC_ENTITIES = [
    ("ENT-001", "Anitha Kumar", "12-05-1991", "9876543210", "12 Sample Rd", "Anita Kumar", "12-05-1991", "9876543210", "12 Sample Road"),
    ("ENT-002", "Karthik Subramanian", "1987-08-23", "9840123456", "44 Anna Salai Chennai", "Karthick Subramanyan", "23/08/1987", "98401-23456", "44 Anna Salai"),
    ("ENT-003", "Priya Darshini", "03-11-1995", "9123456789", "7B Lake View Street", "Priyadharshini R", "03-11-1995", "9123456789", "7B Lakeview St"),
    ("ENT-004", "Mohammed Irfan", "1979-02-14", "9988776655", "88 Gandhi Nagar", "Mohd Irfan", "14-02-1979", "9988776655", "88 Gandhi Ngr"),
    ("ENT-005", "Lakshmi Narayanan", "28-09-1968", "9443210987", "19 Temple Ave", "Laxmi Narayan", "28-09-1968", "", "19 Temple Avenue"),
    ("ENT-006", "Suresh Babu", "07-04-1982", "9789012345", "5 West Masi Rd", "Suresh B", "1982-04-07", "9789012345", "5 W Masi Road"),
    ("ENT-007", "Divya Bharathi", "16-12-1999", "9001122334", "102 Green Park", "Divya Bharati", "16/12/1999", "9001122334", "102 Green Pk"),
    ("ENT-008", "Aravind Swamy", "1990-06-30", "9677889900", "21 Riverfront Lane", "Arvind Swami", "30-06-1990", "9677889901", "21 Riverfront Ln"),
    ("ENT-009", "Meenakshi Sundaram", "22-01-1974", "9500443322", "63 Market St", "Meenakshi S", "22-01-1974", "9500443322", "63 Market Street"),
    ("ENT-010", "Vigneshwaran K", "11-10-1993", "9894561230", "14 Lotus Colony", "Vignesh K", "1993-10-11", "9894561230", ""),
    ("ENT-011", "Revathi Krishnan", "05-03-1985", "9710998877", "302 Cross Cut Rd", "Revathy Krishnan", "05-03-1985", "9710998877", "302 Crosscut Road"),
    ("ENT-012", "Senthil Nathan", "19-07-1977", "9486112233", "9 Bharathi Street", "Senthilnathan", "19/07/1977", "9486112233", "9 Bharathi St"),
    ("ENT-013", "Deepika Padmanabhan", "25-11-2001", "9345678901", "77 Hill Crest Rd", "Deepika P", "25-11-2001", "9345678901", "77 Hillcrest Road"),
    ("ENT-014", "Ramesh Kannan", "08-08-1965", "9842233445", "41 East Park Ave", "Ramesh Kanan", "1965-08-08", "", "41 E Park Avenue"),
    ("ENT-015", "Kavitha Rajendran", "14-05-1988", "9940556677", "52 Kamaraj Salai", "Kavita Rajendran", "14-05-1988", "9940556677", "52 Kamarajar Salai"),
    ("ENT-016", "Harishankar V", "02-09-1992", "9790112299", "18 South Ave", "Hari Shankar", "02/09/1992", "9790112299", "18 South Avenue"),
    ("ENT-017", "Nandhini Devi", "29-04-1996", "9600778811", "27 Silver Oak Rd", "Nandini Devi", "29-04-1996", "9600778811", "27 Silver Oak Road"),
    ("ENT-018", "Prakash Raj", "17-01-1981", "9566332211", "66 Station Road", "Prakash R", "1981-01-17", "9566332211", "66 Station Rd"),
]

UNIQUE_H1_ONLY = [
    ("ENT-101", "H1-201", "H1", "Aishwarya Menon", "09-03-1994", "9811223344", "11 Palm Grove"),
    ("ENT-102", "H1-202", "H1", "Balaji Venkat", "21-06-1972", "9822334455", "22 Cedar Lane"),
    ("ENT-103", "H1-203", "H1", "Charulatha Rao", "15-10-1989", "9833445566", "33 Rose Garden"),
    ("ENT-104", "H1-204", "H1", "Dinesh Kumar", "30-12-1984", "", "45 North Main Rd"),
    ("ENT-105", "H1-205", "H1", "Eswari Natarajan", "18-07-1969", "9855667788", "56 Jasmine St"),
    ("ENT-106", "H1-206", "H1", "Farhan Ahmed", "04-02-1997", "9866778899", "67 Crescent Blvd"),
]

UNIQUE_H2_ONLY = [
    ("ENT-201", "H2-901", "H2", "Gowri Shankar", "13-09-1980", "9711223300", "78 Maple Ave"),
    ("ENT-202", "H2-902", "H2", "Hema Malini", "26-05-1991", "9722334400", "89 Orchid Ct"),
    ("ENT-203", "H2-903", "H2", "Ilangovan S", "07-11-1975", "9733445500", "90 Birch Street"),
    ("ENT-204", "H2-904", "H2", "Janaki Raman", "19-08-1963", "9744556600", ""),
    ("ENT-205", "H2-905", "H2", "Kishore Babu", "24-01-1998", "9755667700", "101 Pine Road"),
    ("ENT-206", "H2-906", "H2", "Lavanya Mohan", "10-04-1986", "9766778800", "112 Valley View"),
]

H3_RECORDS = [
    ("ENT-001", "H3-301", "H3", "Anitha K.", "12-05-1991", "9876543210", "12 Sample Rd"),
    ("ENT-004", "H3-302", "H3", "M. Irfan", "14-02-1979", "9988776655", "88 Gandhi Nagar"),
    ("ENT-007", "H3-303", "H3", "Divya B", "16-12-1999", "9001122334", "102 Green Park"),
    ("ENT-301", "H3-304", "H3", "Naveen Chandran", "06-06-1990", "9611223344", "205 Oak Street"),
    ("ENT-302", "H3-305", "H3", "Oviya Selvam", "20-12-1995", "9622334455", "215 Sunrise Ave"),
    ("ENT-303", "H3-306", "H3", "Raghuvaran P", "11-02-1976", "9633445566", "225 Sunset Blvd"),
]


def build_synthetic_records() -> list[tuple]:
    """Assemble deterministic synthetic records across Hospital A, B, and C."""
    now = datetime.now(timezone.utc).isoformat()
    rows = []

    for idx, item in enumerate(SYNTHETIC_ENTITIES):
        ent_id, n1, d1, p1, a1, n2, d2, p2, a2 = item
        pid_a = "H1-104" if idx == 0 else f"H1-{105 + idx}"
        pid_b = "H2-892" if idx == 0 else f"H2-{893 + idx}"
        rows.append((pid_a, "H1", n1, d1, p1, a1, 1, ent_id, now))
        rows.append((pid_b, "H2", n2, d2, p2, a2, 1, ent_id, now))

    for ent_id, pid, hid, name, dob, phone, addr in UNIQUE_H1_ONLY + UNIQUE_H2_ONLY + H3_RECORDS:
        rows.append((pid, hid, name, dob, phone, addr, 1, ent_id, now))

    # Add a few extra deterministic synthetic noisy variants for ML training sample size
    rng = random.Random(42)
    extra_first = ["Santhosh", "Madhavan", "Pavithra", "Gokul", "Keerthana", "Balasubramanian", "Shalini", "Venkatesh"]
    extra_last = ["Rajan", "Murugan", "Sundar", "Nataraj", "Krishnamurthy", "Pandian", "Subramanian", "Velu"]
    for i in range(12):
        ent_id = f"ENT-4{i:02d}"
        fn = extra_first[i % len(extra_first)]
        ln = extra_last[i % len(extra_last)]
        day = f"{(i * 3 % 27) + 1:02d}"
        mon = f"{(i % 12) + 1:02d}"
        yr = f"{1970 + (i * 2) % 30}"
        phone = f"9{800000000 + i * 1357913}"
        addr = f"{10 + i * 4} Cross Street"
        rows.append((f"H1-4{i:02d}", "H1", f"{fn} {ln}", f"{day}-{mon}-{yr}", phone, addr, 1, ent_id, now))
        # Half of these have a matching record in H2 with slight typos, half are H2 non-matching
        if i < 8:
            noisy_fn = fn[:-1] if len(fn) > 4 else fn + "a"
            noisy_dob = f"{yr}-{mon}-{day}" if i % 2 == 0 else f"{day}/{mon}/{yr}"
            noisy_addr = addr.replace("Street", "St")
            rows.append((f"H2-4{i:02d}", "H2", f"{noisy_fn} {ln}", noisy_dob, phone, noisy_addr, 1, ent_id, now))
        else:
            rows.append((f"H2-5{i:02d}", "H2", f"Saranya {ln}", f"15-03-{1980 + i}", f"9{700000000 + i * 246801}", f"{99 + i} Lake Rd", 1, f"ENT-5{i:02d}", now))

    return rows


def seed_database(db_path: str | None = None, force_reset: bool = False) -> int:
    """Seed SQLite with hospitals and synthetic patient records. Returns inserted count."""
    init_db(db_path)
    conn = get_connection(db_path)
    try:
        existing = conn.execute("SELECT COUNT(*) AS cnt FROM patients").fetchone()["cnt"]
        if existing > 0 and not force_reset:
            return existing

        if force_reset:
            conn.execute("DELETE FROM patients")
            conn.execute("DELETE FROM hospitals")

        now = datetime.now(timezone.utc).isoformat()
        for hid, hname in HOSPITALS:
            conn.execute(
                "INSERT OR REPLACE INTO hospitals (hospital_id, hospital_name, created_at) VALUES (?, ?, ?)",
                (hid, hname, now),
            )

        records = build_synthetic_records()
        conn.executemany(
            """
            INSERT OR REPLACE INTO patients (
                patient_id, hospital_id, name, date_of_birth, phone, address,
                is_synthetic, ground_truth_entity_id, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            records,
        )
        conn.execute(
            "INSERT OR REPLACE INTO dataset_runs (run_id, source_type, file_name, record_count, created_at, status) VALUES (?, ?, ?, ?, ?, ?)",
            ("seed_default", "synthetic_seed", "builtin_synthetic_hospitals.csv", len(records), now, "ready"),
        )
        conn.commit()
        return len(records)
    finally:
        conn.close()
