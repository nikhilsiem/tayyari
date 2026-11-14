# Free official resources (links only)

These are free, official resources students can be pointed to from the tutor. **Link to them; do not copy, re-host or bulk-ingest their content** without checking each publisher's terms. NCERT, for example, allows free reading and download but restricts reproduction and commercial redistribution. Our own seed content (`questions.json`, `concepts.json`) is original and only *aligned* to these syllabi.

Note: the `*.nic.in` and `nmc.org.in` hosts could not be reached from the environment where this file was prepared, so the deep paths below were not click-tested on 2026-11-03. Check every URL from an Indian network before shipping; portal paths change between exam cycles.

## Syllabi and exam notices
| Resource | URL | Notes |
|---|---|---|
| NTA (National Testing Agency) home | https://nta.ac.in/ | Notices, downloads |
| JEE Main portal | https://jeemain.nta.nic.in/ | Information bulletin (syllabus annexure), notices |
| NEET-UG portal | https://neet.nta.nic.in/ | Information bulletin, syllabus |
| NMC NEET-UG syllabus page | https://www.nmc.org.in/neet/neet-ug/ | NMC prescribes the NEET-UG syllabus |
| JEE Advanced (organising IIT) | https://jeeadv.ac.in/ | Syllabus, past papers with answer keys |

## Past papers and answer keys
| Resource | URL | Notes |
|---|---|---|
| NTA downloads (question papers, final answer keys) | https://nta.ac.in/Downloads | Also posted per exam on the JEE Main and NEET-UG portals under "Final Answer Key" / "Question Paper" |
| JEE Main final answer keys | https://jeemain.nta.nic.in/ | Look for session-wise "Final Answer Key" notices |
| NEET-UG final answer keys | https://neet.nta.nic.in/ | Final answer keys published after challenge window |
| JEE Advanced past papers | https://jeeadv.ac.in/archive.html | Papers and answer keys by year (path may vary) |

Use past papers for **linking and difficulty calibration only**. Do not reproduce them in the question bank.

## Textbooks and courses
| Resource | URL | Notes |
|---|---|---|
| NCERT e-textbooks (Classes 1-12, English/Hindi/Urdu) | https://ncert.nic.in/textbook.php | Chapter PDFs of the rationalised editions |
| ePathshala (NCERT app/portal) | https://epathshala.nic.in/ | E-books, audio and video |
| DIKSHA (national school platform, many Indian languages) | https://diksha.gov.in/ | State-board and CBSE content, energised textbooks via QR codes |
| NPTEL (IIT/IISc courses) | https://nptel.ac.in/ | Undergraduate-level depth for advanced learners |
| SWAYAM | https://swayam.gov.in/ | Free MOOCs, includes Class 11-12 (NIOS/NCERT) courses |
| SWAYAM Prabha (free DTH/education channels, incl. IIT-PAL JEE lectures) | https://swayamprabha.gov.in/ | Recorded JEE-oriented lectures by IIT faculty |
| NIOS senior secondary study material | https://www.nios.ac.in/ | Free self-study material in English and Hindi |

## JEE question banks and datasets (open / community)
Community datasets are unofficial re-typings of exam papers. The papers themselves belong to NTA / the IITs, so **use these to find and cross-check questions and for difficulty calibration; do not bulk-copy them into `questions.json`**, and check each dataset's licence and provenance before any ingestion. Checked 2026-11-14: the Hugging Face, Kaggle and Notion pages below opened (HTTP 200); SATHEE and GitHub returned 403 to our script (bot block), so open them in a browser.

| Resource | URL | Notes |
|---|---|---|
| SATHEE IIT Kanpur JEE PYQs | https://sathee.iitk.ac.in/pyqs/jee/ | 15-year (2009-2024) JEE Main and Advanced previous-year questions with detailed solutions and video explanations |
| JEE Main PYQs database (GitHub, HostServer001) | https://github.com/HostServer001/jee_mains_pyqs_data_base | Structured database of 14,000+ JEE Main questions, with precomputed embeddings, clustering and HTML rendering |
| Hugging Face: soughed/jee-main-questions | https://huggingface.co/datasets/soughed/jee-main-questions | 2,300+ JEE Main questions (Physics, Chemistry, Maths) with metadata and worked solutions |
| Hugging Face: CK0607/2025-Jee-Mains-Question | https://huggingface.co/datasets/CK0607/2025-Jee-Mains-Question | CSV of 2025 JEE Main mathematics questions, split by shift |
| Hugging Face: Reja1/jee-neet-benchmark | https://huggingface.co/datasets/Reja1/jee-neet-benchmark | MIT. JEE Advanced, JEE Main and NEET questions as images, built to benchmark LLMs; useful for evaluating Vigya |

## NEET-UG question banks and datasets
| Resource | URL | Notes |
|---|---|---|
| SATHEE IIT Kanpur NEET PYQ database | https://sathee.iitk.ac.in/pyqs/neet/database | AIPMT and NEET-UG previous-year questions (2009-2024), browsable by year |
| NTA NEET-UG archive (question papers, answer keys) | https://neet.nta.nic.in/ | The only authoritative source. NTA publishes answer keys, not worked solutions; copies on other sites can contain errors |
| Hugging Face: Reja1/jee-neet-benchmark | https://huggingface.co/datasets/Reja1/jee-neet-benchmark | Same benchmark as above; includes NEET papers |
| Hugging Face: dipikakhullar/neet | https://huggingface.co/datasets/dipikakhullar/neet | MIT, small community upload; verify answers against NTA keys before use |
| NCERT Biology / Physics / Chemistry Class 11-12 | https://ncert.nic.in/textbook.php | NEET-UG is NCERT-based; Biology especially. See the textbook table above |
| NMC NEET-UG syllabus | https://www.nmc.org.in/neet/neet-ug/ | Official syllabus (also listed above) |

## CBSE Class 11-12
| Resource | URL | Notes |
|---|---|---|
| CBSE Academic portal | https://cbseacademic.nic.in/ | Official curriculum, sample question papers (SQP) with marking schemes (MS) and past board-paper notices for Classes XI and XII (Physics 042, Chemistry 043, Maths 041, Biology 044). Not reachable from our build host; check from an Indian network |
| CBSE main site | https://www.cbse.gov.in/ | Circulars, datesheets, results |
| NCERT Exemplar problems (Class 11-12) | https://ncert.nic.in/exemplar-problems.php | Higher-order practice problems per chapter; PDF links may move |
| Hugging Face: AdithyaSNair/cbse-papers-2009-2025 | https://huggingface.co/datasets/AdithyaSNair/cbse-papers-2009-2025 | CC-BY-4.0 tag, but the dataset card is empty: confirm what it contains and where it came from before relying on it |
| Hugging Face: xnileshtiwari/CBSE-Class-12th_2024_PYQs__structured | https://huggingface.co/datasets/xnileshtiwari/CBSE-Class-12th_2024_PYQs__structured | MIT. CBSE Class 12 2024 papers, structured, with topic and chapter tags and parsed figures |
| Hugging Face: ayush7/CBSE_ALL_DATA_all_sub_all_class_v0.4 | https://huggingface.co/datasets/ayush7/CBSE_ALL_DATA_all_sub_all_class_v0.4 | All subjects and classes; no licence stated, so treat as reference only |

## ICSE / ISC (CISCE) Class 11-12
| Resource | URL | Notes |
|---|---|---|
| CISCE home | https://cisce.org/ | Council for the Indian School Certificate Examinations: ISC syllabus (Classes XI-XII), circulars, notices (returned 403 to our script; open in a browser) |
| CISCE archive library | https://cisce.org/archive-library/ | Official specimen papers and previous-year ISC / ICSE papers |
| CISCE specimen papers 2025 (PDF) | https://cisce.org/wp-content/uploads/2024/05/Specimen-Question-Papers-in-selected-subjects-for-ICSE-and-ISC-Year-2025.pdf | Example of the specimen-paper format (URL taken from a search result; not opened) |
| ISC Physics, Chemistry, Maths, Biology syllabus | https://cisce.org/ (Publications / Syllabus) | ISC covers more than CBSE in places (for example practicals and some topics); pick the current year |

No openly licensed ICSE/ISC question dataset turned up on Hugging Face, Kaggle or GitHub, so for ISC link to the CISCE archive.

## Student and analytics datasets (not for tutoring content)
| Resource | URL | Notes |
|---|---|---|
| Kaggle: JEE preparation survey (college students) | https://www.kaggle.com/datasets/ritikasinghkatoch/jee-preparation-data-from-college-students | Survey: when students start JEE prep, drop-year choices, coaching preferences. Useful for product research |
| Kaggle: JEE Mains dataset 2009-2026 | https://www.kaggle.com/datasets/rafi003/jee-mains-dataset | Marks, percentiles, ranks and college allotment data. Useful for rank / college predictors |

## Planning and tracking templates
| Resource | URL | Notes |
|---|---|---|
| Notion JEE Prep template | https://www.notion.com/templates/jee-prep | Daily PCM timetable, chapter tracker, Class 11 backlog, weak / strong topic analytics. A model for Vigya's study-plan features |

## Language and terminology (for the 7 tutor languages)
| Resource | URL | Notes |
|---|---|---|
| Bhashini (National Language Translation Mission) | https://bhashini.gov.in/ | Translation/ASR/TTS models and APIs; check licence for commercial use |
| Bhashini glossary / Anuvaad resources | https://bhashini.gov.in/ (Resources section) | Domain glossaries; confirm path on the site |
| CSTT (Commission for Scientific and Technical Terminology) | https://cstt.education.gov.in/ | Official Hindi and regional-language technical terms, subject glossaries |

Guidance: in voice answers, keep the common English technical term ("velocity", "mole") as primary and give the CSTT/Bhashini term as a gloss, because students write exams with English terminology (or the official translated paper).

## Policy and compliance
| Resource | URL | Notes |
|---|---|---|
| DPDP Act 2023 and DPDP Rules 2025 (MeitY) | https://www.meity.gov.in/ | Primary text; Rules notified as G.S.R. 846(E), 13 Nov 2025 |
| Tele-MANAS mental health helpline | https://telemanas.mohfw.gov.in/ | 14416, for exam-stress escalation in the tutor |
