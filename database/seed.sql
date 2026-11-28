-- ============================================================================
-- AgroCare - Seed Data
-- Verified general agronomic information (ICAR / PlantVillage / Extension guides)
-- Non-chemical & IPM cultural/sanitation guidance; no invented chemical dosages.
-- Languages: English (en), Telugu (te), Hindi (hi)
-- ============================================================================

USE agrocare_db;

SET NAMES utf8mb4;

-- ----------------------------------------------------------------------------
-- Crops
-- ----------------------------------------------------------------------------
INSERT INTO crops (id, crop_name, description) VALUES
(1, 'Tomato', 'Warm-season solanaceous fruit crop widely grown in India; susceptible to foliar blights, bacterial spot, and viral curl diseases.'),
(2, 'Potato', 'Starchy tuber crop sensitive to late blight and early blight under cool, humid, or wet field conditions.'),
(3, 'Pepper (Bell)', 'Capsicum annum vegetable crop affected by bacterial leaf spot during warm, rainy weather.'),
(4, 'Corn (Maize)', 'Major cereal crop vulnerable to northern leaf blight, common rust, and gray leaf spot.'),
(5, 'Rice', 'Staple paddy crop commonly affected by blast, brown spot, and bacterial leaf blight.'),
(6, 'Apple', 'Temperate orchard crop susceptible to apple scab, black rot, and cedar apple rust.')
ON DUPLICATE KEY UPDATE description = VALUES(description);

-- Crop Translations (te, hi)
INSERT INTO translations (entity_type, entity_id, language_code, translated_name, translated_description) VALUES
('crop', 1, 'te', 'టమాటా', 'భారతదేశంలో విస్తృతంగా సాగు చేసే వేసవి-వర్షాకాల పంట. ఆకు మచ్చ, ముడత మరియు ఎండు తెగుళ్లకు గురయ్యే అవకాశం ఉంది.'),
('crop', 1, 'hi', 'टमाटर', 'भारत में व्यापक रूप से उगाई जाने वाली सब्जी की फसल, जो पत्ती धब्बा और झुलसा रोगों के प्रति संवेदनशील होती है।'),
('crop', 2, 'te', 'బంగాళాదుంప', 'చల్లని మరియు తేమతో కూడిన వాతావరణంలో ఆకు మాడు మరియు ముందస్తు ఎండు తెగుళ్లకు సున్నితంగా ఉండే దుంప పంట.'),
('crop', 2, 'hi', 'आलू', 'ठंडे और नम मौसम में झुलसा रोगों के प्रति संवेदनशील प्रमुख कंद फसल।'),
('crop', 3, 'te', 'బెంగళూరు మిరప (క్యాప్సికం)', 'వెచ్చని మరియు వర్షపు వాతావరణంలో బాక్టీరియల్ ఆకు మచ్చ తెగులు వచ్చే అవకాశం ఉన్న కూరగాయ పంట.'),
('crop', 3, 'hi', 'शिमला मिर्च', 'गर्म और बरसात के मौसम में जीवाणु पत्ती धब्बा से प्रभावित होने वाली सब्जी की फसल।'),
('crop', 4, 'te', 'మొక్కజొన్న', 'ఆకు మాడు మరియు తుప్పు తెగుళ్లకు గురయ్యే ప్రధాన తృణధాన్య పంట.'),
('crop', 4, 'hi', 'मक्का', 'पत्ती झुलसा और रतुआ रोगों से प्रभावित होने वाली प्रमुख अनाज फसल।'),
('crop', 5, 'te', 'వరి', 'అగ్గి తెగులు, గోధుమ మచ్చ మరియు బాక్టీరియల్ ఎండు తెగుళ్లు ఆశించే ప్రధాన ఆహార పంట.'),
('crop', 5, 'hi', 'धान (चावल)', 'ब्लास्ट, भूरा धब्बा और जीवाणु पत्ती झुलसा से प्रभावित होने वाली प्रमुख खाद्यान्न फसल।'),
('crop', 6, 'te', 'ఆపిల్', 'స్కాబ్ మరియు నల్ల కుళ్ళు తెగుళ్లు ఆశించే ఉద్యానవన పంట.'),
('crop', 6, 'hi', 'सेब', 'स्कैब और ब्लैक रॉट जैसे फफूंद रोगों से प्रभावित होने वाली बागवानी फसल।')
ON DUPLICATE KEY UPDATE translated_name = VALUES(translated_name), translated_description = VALUES(translated_description);

-- ----------------------------------------------------------------------------
-- Diseases (aligned with PlantVillage class labels + Rice extension classes)
-- ----------------------------------------------------------------------------
INSERT INTO diseases (id, crop_id, disease_name, model_label, description, causes, prevention, is_healthy) VALUES
(1, 1, 'Tomato Early Blight', 'Tomato___Early_blight',
 'Fungal disease causing dark concentric target-like spots on older lower leaves, leading to yellowing and premature defoliation.',
 'Caused by the fungus Alternaria solani; spreads via infected crop debris, soil splash from rain or overhead irrigation, and warm humid weather.',
 'Use disease-free seeds, practice 2-3 year crop rotation with non-solanaceous crops, mulch soil to reduce splash, water at the root zone, and remove lower infected leaves.',
 0),
(2, 1, 'Tomato Late Blight', 'Tomato___Late_blight',
 'Rapidly spreading water-soaked dark lesions on leaves and stems with white moldy growth on leaf undersides during cool, wet weather.',
 'Caused by the oomycete Phytophthora infestans; favored by high humidity, cool nights, prolonged leaf wetness, and wind-borne spores.',
 'Avoid overhead irrigation, ensure wide plant spacing for airflow, destroy volunteer tomato and potato plants, and plant resistant varieties where available.',
 0),
(3, 1, 'Tomato Bacterial Spot', 'Tomato___Bacterial_spot',
 'Small water-soaked dark spots on leaves and raised scabby spots on fruit; severely affected leaves turn yellow and drop.',
 'Caused by Xanthomonas bacteria; enters through natural openings or wounds and spreads rapidly by splashing rain, contaminated tools, and infected seeds.',
 'Use certified pathogen-free seed, sanitize pruning tools, avoid working in wet fields, and remove severely infected plants early.',
 0),
(4, 1, 'Tomato Yellow Leaf Curl Virus', 'Tomato___Tomato_Yellow_Leaf_Curl_Virus',
 'Viral disease causing upward curling and yellowing of leaf margins, stunted plant growth, and severe flower/fruit drop.',
 'Transmitted primarily by the silverleaf whitefly (Bemisia tabaci); not spread by casual contact or seed.',
 'Use insect-proof nursery nets, control weeds that host whiteflies, install yellow sticky traps for monitoring, and rogue out infected seedlings early.',
 0),
(5, 1, 'Tomato Healthy', 'Tomato___healthy',
 'No visible symptoms of foliar disease. Leaves show uniform green color, normal turgor, and healthy growth.',
 'Not applicable — plant tissue appears healthy.',
 'Maintain balanced nutrition, regular drip irrigation, good field drainage, and weekly scouting for early pest or disease signs.',
 1),
(6, 2, 'Potato Early Blight', 'Potato___Early_blight',
 'Brown to black circular spots with concentric rings on older potato leaves, gradually reducing photosynthetic leaf area.',
 'Caused by Alternaria solani fungus; thrives in warm temperatures alternating with high humidity and stressed plants lacking adequate nutrition.',
 'Plant certified seed tubers, rotate out of potato/tomato for 3 years, maintain balanced soil fertility, and clear post-harvest haulms.',
 0),
(7, 2, 'Potato Late Blight', 'Potato___Late_blight',
 'Irregular pale-to-dark green water-soaked lesions on leaves and stems that turn brown-black and rot rapidly in wet weather.',
 'Caused by Phytophthora infestans; spreads quickly in cool, misty, or rainy conditions via airborne sporangia and infected seed tubers.',
 'Plant disease-free certified seed tubers, hill soil well around tubers, eliminate cull piles, and monitor weather forecasts during humid periods.',
 0),
(8, 2, 'Potato Healthy', 'Potato___healthy',
 'Healthy potato foliage free from necrotic lesions, blight spots, or chlorotic mosaic patterns.',
 'Not applicable — plant foliage appears healthy.',
 'Continue clean seed use, proper earthing up, well-drained ridges, and regular field monitoring.',
 1),
(9, 3, 'Pepper Bell Bacterial Spot', 'Pepper,_bell___Bacterial_spot',
 'Dark, water-soaked circular leaf lesions that turn brown with yellow halos, often causing leaf drop and fruit blemishes.',
 'Caused by Xanthomonas campestris pv. vesicatoria; spreads through infected seed, splashing rain, and wind-driven moisture.',
 'Sow pathogen-free seed, practice crop rotation, improve drainage, avoid overhead watering, and disinfect stakes and tools.',
 0),
(10, 3, 'Pepper Bell Healthy', 'Pepper,_bell___healthy',
 'Healthy bell pepper leaves with uniform deep green coloration and no spots or curling.',
 'Not applicable — plant foliage appears healthy.',
 'Maintain steady soil moisture, balanced fertilization, and clean field borders.',
 1),
(11, 4, 'Corn Northern Leaf Blight', 'Corn_(maize)___Northern_Leaf_Blight',
 'Long, cigar-shaped gray-green to tan lesions running parallel to leaf veins, reducing grain fill when severe.',
 'Caused by the fungus Exserohilum turcicum; overwinters in infected corn residue and spreads under moderate temperatures and heavy dew.',
 'Select resistant maize hybrids, rotate with non-host crops like legumes, and incorporate or remove infected crop residue after harvest.',
 0),
(12, 4, 'Corn Common Rust', 'Corn_(maize)___Common_rust_',
 'Small, powdery cinnamon-brown pustules scattered on both upper and lower leaf surfaces.',
 'Caused by the fungus Puccinia sorghi; wind-blown spores infect leaves during cool to moderate temperatures and high humidity.',
 'Grow rust-tolerant hybrids, plant early within recommended local windows, and monitor fields during cool humid spells.',
 0),
(13, 4, 'Corn Healthy', 'Corn_(maize)___healthy',
 'Healthy maize foliage without rust pustules, necrotic streaks, or blight lesions.',
 'Not applicable — crop foliage appears healthy.',
 'Maintain recommended spacing, balanced nitrogen and potassium, and weed-free rows.',
 1),
(14, 5, 'Rice Blast', 'Rice___Leaf_blast',
 'Diamond or spindle-shaped lesions with gray centers and dark brown margins on leaves; can also affect nodes and panicles.',
 'Caused by the fungus Magnaporthe oryzae; favored by excess nitrogen, cloudy wet weather, and prolonged leaf dew.',
 'Use blast-resistant rice varieties, avoid excessive nitrogen split doses, maintain proper water level, and burn or compost heavily infected straw safely.',
 0),
(15, 5, 'Rice Brown Spot', 'Rice___Brown_spot',
 'Oval to circular dark brown spots with yellow halos on leaves and discolored grains, common in nutrient-poor soils.',
 'Caused by Bipolaris oryzae fungus; associated with potassium/silicon deficiency, moisture stress, and infected seed.',
 'Use clean healthy seed, correct soil nutrient deficiencies (especially potassium and zinc), and ensure proper field leveling and water management.',
 0),
(16, 6, 'Apple Scab', 'Apple___Apple_scab',
 'Olive-green to dark velvety spots on leaves and corky scabby lesions on fruits, causing premature leaf fall.',
 'Caused by the fungus Venturia inaequalis; overwinters on fallen orchard leaves and releases spores during spring rains.',
 'Rake and destroy fallen leaves in autumn, prune trees to improve canopy airflow, and plant scab-resistant apple cultivars.',
 0)
ON DUPLICATE KEY UPDATE
    description = VALUES(description),
    causes = VALUES(causes),
    prevention = VALUES(prevention),
    is_healthy = VALUES(is_healthy);

-- Disease Translations (Telugu & Hindi - natural farmer terminology)
INSERT INTO translations (entity_type, entity_id, language_code, translated_name, translated_description, translated_causes, translated_prevention) VALUES
('disease', 1, 'te', 'టమాటా ముందస్తు ఆకు మాడు తెగులు (ఎర్లీ బ్లైట్)',
 'కింది పాత ఆకులపై గోధుమ రంగు వలయాకారపు మచ్చలు ఏర్పడి ఆకులు పసుపు రంగులోకి మారి రాలిపోతాయి.',
 'ఆల్టర్నేరియా సోలానీ అనే శిలీంధ్రం వల్ల వస్తుంది. పాత పంట అవశేషాలు, వర్షపు నీటి తుంపర్లు మరియు వెచ్చని తేమ వాతావరణం ద్వారా వ్యాపిస్తుంది.',
 'తెగులు లేని విత్తనాలు వాడాలి, పంట మార్పిడి చేయాలి, మొక్కల మొదళ్ల వద్దే నీరు పెట్టాలి మరియు కింది వ్యాధిగ్రస్త ఆకులను తొలగించాలి.'),
('disease', 1, 'hi', 'टमाटर का अगेती झुलसा (अर्ली ब्लाइट)',
 'निचली पुरानी पत्तियों पर गहरे छल्लेदार भूरे धब्बे बनते हैं, जिससे पत्तियां पीली पड़कर झड़ने लगती हैं।',
 'अल्टरनेरिया सोलानी फफूंद के कारण होता है। यह पुराने फसल अवशेषों, बारिश की छींटों और गर्म-नम मौसम में फैलता है।',
 'रोगमुक्त बीज का उपयोग करें, 2-3 साल का फसल चक्र अपनाएं, जड़ों के पास सिंचाई करें और संक्रमित निचली पत्तियों को हटा दें।'),

('disease', 2, 'te', 'టమాటా ఆలస్య ఆకు మాడు తెగులు (లేట్ బ్లైట్)',
 'చల్లని, తేమ వాతావరణంలో ఆకులు మరియు కాండంపై నీటిలో నానినట్లు ఉండే ముదురు మచ్చలు వేగంగా వ్యాపిస్తాయి. ఆకు అడుగున తెల్లని బూజు కనిపించవచ్చు.',
 'ఫైటోఫ్తోరా ఇన్‌ఫెస్టాన్స్ అనే వ్యాధికారకం వల్ల కలుగుతుంది. అధిక తేమ, చల్లని రాత్రులు మరియు గాలి ద్వారా వేగంగా వ్యాపిస్తుంది.',
 'పైనుంచి నీరు చల్లడం ఆపాలి, మొక్కల మధ్య సరైన గాలి వెలుతురు ఉండేలా దూరం పాటించాలి మరియు తెగులు సోకిన మొక్కలను వెంటనే వేరు చేయాలి.'),
('disease', 2, 'hi', 'टमाटर का पछेती झुलसा (लेट ब्लाइट)',
 'ठंडे और नम मौसम में पत्तियों और तनों पर पानी से भीगे गहरे धब्बे तेजी से फैलते हैं और पत्ती की निचली सतह पर सफेद फफूंद दिख सकती है।',
 'फाइटोफ्थोरा इन्फेस्टन्स के कारण होता है। अधिक नमी, ठंडी रातें और हवा में मौजूद बीजाणु इसके प्रसार को बढ़ाते हैं।',
 'ऊपर से सिंचाई न करें, पौधों के बीच हवा के लिए उचित दूरी रखें और रोग प्रतिरोधी किस्मों को प्राथमिकता दें।'),

('disease', 3, 'te', 'టమాటా బాక్టీరియల్ మచ్చ తెగులు',
 'ఆకులపై చిన్న నీటి మచ్చలు మరియు కాయలపై గరుకు మచ్చలు ఏర్పడతాయి. తీవ్రంగా సోకిన ఆకులు పసుపు రంగులోకి మారి రాలిపోతాయి.',
 'జాంథోమోనాస్ బాక్టీరియా వల్ల కలుగుతుంది. వర్షపు చినుకులు, కలుషితమైన పనిముట్లు మరియు విత్తనాల ద్వారా వ్యాపిస్తుంది.',
 'ధృవీకరించబడిన ఆరోగ్యకర విత్తనాలు వాడాలి, పంట తడిగా ఉన్నప్పుడు పొలంలో పనిచేయరాదు మరియు పనిముట్లను శుభ్రంగా ఉంచాలి.'),
('disease', 3, 'hi', 'टमाटर का जीवाणु धब्बा रोग',
 'पत्तियों पर छोटे पानी जैसे काले धब्बे और फलों पर उभरे खुरदुरे धब्बे बनते हैं; प्रभावित पत्तियां पीली होकर गिर जाती हैं।',
 'जैंथोमोनास जीवाणु के कारण होता है। बारिश की बौछारों, दूषित औजारों और संक्रमित बीजों से फैलता है।',
 'प्रमाणित रोगमुक्त बीज बोएं, कटाई-छंटाई के औजार साफ रखें और गीली फसल में काम करने से बचें।'),

('disease', 4, 'te', 'టమాటా పసుపు ఆకు ముడత వైరస్',
 'ఆకుల అంచులు పైకి ముడుచుకుని పసుపు రంగులోకి మారుతాయి. మొక్క పెరుగుదల ఆగిపోయి పూత, పిందె రాలిపోతాయి.',
 'తెల్లదోమ (వైట్‌ఫ్లై) ద్వారా ఈ వైరస్ ఒక మొక్క నుండి మరొక మొక్కకు వ్యాపిస్తుంది.',
 'నారుమడికి కీటక నిరోధక వలలు వాడాలి, పొలం చుట్టూ కలుపు మొక్కలు లేకుండా చూడాలి మరియు తెల్లదోమ పర్యవేక్షణకు పసుపు జిగురు అట్టలు పెట్టాలి.'),
('disease', 4, 'hi', 'टमाटर पीला पर्ण कुंचन विषाणु (लीफ कर्ल)',
 'पत्तियों के किनारे ऊपर की ओर मुड़कर पीले पड़ जाते हैं, पौधे की बढ़वार रुक जाती है और फूल-फल झड़ जाते हैं।',
 'मुख्य रूप से सफेद मक्खी (व्हाइटफ्लाई) द्वारा फैलने वाला विषाणु जनित रोग।',
 'नर्सरी को कीट-रोधी जाली से ढकें, खेत के आसपास के खरपतवार साफ रखें और निगरानी के लिए पीले चिपचिपे ट्रैप लगाएं।'),

('disease', 5, 'te', 'ఆరోగ్యకరమైన టమాటా మొక్క',
 'ఆకులపై ఎలాంటి తెగులు లక్షణాలు లేవు. ఆకులు సమాన ఆకుపచ్చ రంగుతో ఆరోగ్యంగా ఉన్నాయి.',
 'వర్తించదు — మొక్క ఆరోగ్యంగా ఉంది.',
 'సమతుల్య పోషకాలు, క్రమమైన డ్రిప్ నీటిపారుదల మరియు వారానికి ఒకసారి పొలం పరిశీలన కొనసాగించండి.'),
('disease', 5, 'hi', 'स्वस्थ टमाटर पौधा',
 'पत्तियों पर किसी रोग के लक्षण नहीं हैं। पत्तियां समान रूप से हरी और स्वस्थ दिखाई दे रही हैं।',
 'लागू नहीं — पौधा स्वस्थ है।',
 'संतुलित पोषण, नियमित सिंचाई, जल निकासी और साप्ताहिक खेत निरीक्षण बनाए रखें।'),

('disease', 6, 'te', 'బంగాళాదుంప ముందస్తు ఆకు మాడు తెగులు',
 'పాత ఆకులపై వలయాల ఆకారంలో గోధుమ-నలుపు మచ్చలు కనిపించి, ఆకుల శక్తి తగ్గుతుంది.',
 'ఆల్టర్నేరియా సోలానీ శిలీంధ్రం వల్ల వెచ్చని మరియు తేమ వాతావరణంలో వస్తుంది.',
 'నాణ్యమైన విత్తన దుంపలు వాడాలి, మూడేళ్ల పంట మార్పిడి చేయాలి మరియు పంట తర్వాత వ్యర్థాలను తొలగించాలి.'),
('disease', 6, 'hi', 'आलू का अगेती झुलसा',
 'पुरानी पत्तियों पर संकेंद्रित छल्लों वाले भूरे से काले धब्बे दिखाई देते हैं।',
 'अल्टरनेरिया सोलानी फफूंद के कारण होता है, जो गर्म व नम मौसम और कमजोर पौधों में बढ़ता है।',
 'प्रमाणित बीज कंद उपयोग करें, तीन वर्षीय फसल चक्र अपनाएं और फसल अवशेष साफ करें।'),

('disease', 7, 'te', 'బంగాళాదుంప ఆలస్య ఆకు మాడు తెగులు',
 'ఆకులు మరియు కాండంపై నీటిలో నానినట్లు మచ్చలు వేగంగా నల్లబడి కుళ్ళిపోతాయి.',
 'ఫైటోఫ్తోరా ఇన్‌ఫెస్టాన్స్ కారణంగా చల్లని, మంచు మరియు వర్షపు పరిస్థితుల్లో వేగంగా వ్యాపిస్తుంది.',
 'వ్యాధి లేని విత్తన దుంపలు వాడాలి, బోదెలకు సరిగ్గా మట్టి ఎగదోయాలి మరియు తేమ రోజుల్లో పంటను జాగ్రత్తగా పరిశీలించాలి.'),
('disease', 7, 'hi', 'आलू का पछेती झुलसा',
 'पत्तियों और तनों पर अनियमित गीले धब्बे बनते हैं जो नमी में तेजी से काले होकर सड़ जाते हैं।',
 'फाइटोफ्थोरा इन्फेस्टन्स के कारण ठंडे, कोहरे और बरसात के मौसम में तेजी से फैलता है।',
 'रोगमुक्त प्रमाणित बीज कंद बोएं, मेड़ों पर अच्छी मिट्टी चढ़ाएं और नमी में नियमित निगरानी रखें।'),

('disease', 8, 'te', 'ఆరోగ్యకరమైన బంగాళాదుంప మొక్క',
 'ఆకులపై ఎలాంటి మచ్చలు లేదా ఎండు తెగులు లక్షణాలు లేవు.',
 'వర్తించదు — మొక్క ఆరోగ్యంగా ఉంది.',
 'శుభ్రమైన విత్తన దుంపలు, మంచి నీటి పారుదల మరియు క్రమమైన పర్యవేక్షణ కొనసాగించండి.'),
('disease', 8, 'hi', 'स्वस्थ आलू पौधा',
 'आलू की पत्तियों पर झुलसा या किसी अन्य रोग के धब्बे नहीं हैं।',
 'लागू नहीं — पौधा स्वस्थ है।',
 'स्वच्छ बीज कंद, उचित जल निकासी और नियमित खेत निरीक्षण जारी रखें।'),

('disease', 9, 'te', 'క్యాప్సికం బాక్టీరియల్ ఆకు మచ్చ తెగులు',
 'ఆకులపై పసుపు వలయాలతో కూడిన ముదురు మచ్చలు ఏర్పడి ఆకులు రాలిపోతాయి.',
 'జాంథోమోనాస్ బాక్టీరియా వల్ల వర్షపు చినుకులు మరియు కలుషిత విత్తనాల ద్వారా వ్యాపిస్తుంది.',
 'ఆరోగ్యకర విత్తనాలు వాడాలి, పంట మార్పిడి చేయాలి మరియు పనిముట్లను శుభ్రపరచాలి.'),
('disease', 9, 'hi', 'शिमला मिर्च जीवाणु पत्ती धब्बा',
 'पत्तियों पर पीले घेरे वाले गहरे धब्बे बनते हैं जिससे पत्तियां झड़ जाती हैं और फलों पर दाग पड़ते हैं।',
 'जैंथोमोनास जीवाणु के कारण संक्रमित बीज और बारिश की छींटों से फैलता है।',
 'रोगमुक्त बीज बोएं, फसल चक्र अपनाएं और ऊपर से सिंचाई से बचें।'),

('disease', 10, 'te', 'ఆరోగ్యకరమైన క్యాప్సికం మొక్క',
 'ఆకులు ముదురు ఆకుపచ్చగా మరియు ఎటువంటి మచ్చలు లేకుండా ఆరోగ్యంగా ఉన్నాయి.',
 'వర్తించదు — మొక్క ఆరోగ్యంగా ఉంది.',
 'సరైన తేమ, సమతుల్య ఎరువులు మరియు కలుపు నియంత్రణ పాటించండి.'),
('disease', 10, 'hi', 'स्वस्थ शिमला मिर्च पौधा',
 'पत्तियां गहरी हरी और बिना किसी धब्बे या मुड़ाव के स्वस्थ हैं।',
 'लागू नहीं — पौधा स्वस्थ है।',
 'संतुलित नमी, पोषण और खरपतवार रहित खेत बनाए रखें।'),

('disease', 11, 'te', 'మొక్కజొన్న ఉత్తర ఆకు మాడు తెగులు',
 'ఆకుల ఈనెలకు సమాంతరంగా పొడవైన బూడిద-గోధుమ రంగు మచ్చలు ఏర్పడతాయి.',
 'ఎక్సెరోహిలం టర్సికం శిలీంధ్రం వల్ల మితమైన ఉష్ణోగ్రత మరియు మంచు పరిస్థితుల్లో వస్తుంది.',
 'తెగులును తట్టుకునే హైబ్రిడ్ విత్తనాలు ఎంచుకోండి మరియు పంట మార్పిడి చేయండి.'),
('disease', 11, 'hi', 'मक्का उत्तरी पत्ती झुलसा',
 'पत्तियों की शिराओं के समानांतर लंबे सिगार जैसे भूरे-सलेटी धब्बे बनते हैं।',
 'एक्सरोहिलम टर्सिकम फफूंद के कारण नमी और ओस वाले मौसम में फैलता है।',
 'रोग-प्रतिरोधी संकर किस्में लगाएं, फसल चक्र अपनाएं और पुराने अवशेष हटाएं।'),

('disease', 12, 'te', 'మొక్కజొన్న సాధారణ తుప్పు తెగులు',
 'ఆకుల పై మరియు కింది భాగాల్లో చిన్న గోధుమ రంగు తుప్పు పొక్కులు కనిపిస్తాయి.',
 'పుక్సినియా సోర్ఘీ శిలీంధ్రం వల్ల గాలి ద్వారా చల్లని తేమ వాతావరణంలో వ్యాపిస్తుంది.',
 'తుప్పు తెగులును తట్టుకునే రకాలను సాగు చేయండి మరియు సకాలంలో విత్తడం చేయండి.'),
('disease', 12, 'hi', 'मक्का का सामान्य रतुआ रोग',
 'पत्तियों की दोनों सतहों पर छोटे दालचीनी-भूरे रंग के चूर्णी दाने उभर आते हैं।',
 'पक्सिनिया सोरघी फफूंद के हवा में उड़ने वाले बीजाणुओं से ठंडे नम मौसम में फैलता है।',
 'रतुआ-सहिष्णु किस्मों की बुवाई समय पर करें और खेत की निगरानी रखें।'),

('disease', 13, 'te', 'ఆరోగ్యకరమైన మొక్కజొన్న మొక్క',
 'ఆకులపై తుప్పు లేదా మాడు తెగులు మచ్చలు ఏవీ లేవు.',
 'వర్తించదు — పంట ఆరోగ్యంగా ఉంది.',
 'సరైన మొక్కల దూరం, సమతుల్య నత్రజని-పొటాష్ మరియు కలుపు నియంత్రణ కొనసాగించండి.'),
('disease', 13, 'hi', 'स्वस्थ मक्का पौधा',
 'मक्के की पत्तियां बिना किसी रतुआ या झुलसा लक्षण के स्वस्थ हैं।',
 'लागू नहीं — फसल स्वस्थ है।',
 'उचित दूरी, संतुलित उर्वरक और खरपतवार नियंत्रण बनाए रखें।'),

('disease', 14, 'te', 'వరి అగ్గి తెగులు (బ్లాస్ట్)',
 'ఆకులపై కన్ను లేదా వజ్రం ఆకారంలో బూడిద మధ్యభాగం మరియు గోధుమ అంచులతో మచ్చలు ఏర్పడతాయి.',
 'మాగ్నాపోర్తే ఒరైజే శిలీంధ్రం వల్ల అధిక నత్రజని మరియు మబ్బుతో కూడిన తేమ వాతావరణంలో వస్తుంది.',
 'అగ్గి తెగులును తట్టుకునే వరి రకాలను సాగు చేయండి, అధిక నత్రజని వాడకాన్ని తగ్గించండి మరియు పొలంలో సరైన నీటి మట్టం ఉంచండి.'),
('disease', 14, 'hi', 'धान का झोंका रोग (ब्लास्ट)',
 'पत्तियों पर आंख या हीरे के आकार के धब्बे बनते हैं जिनका केंद्र सलेटी और किनारे गहरे भूरे होते हैं।',
 'मैग्नापोर्थे ओराइजी फफूंद के कारण अधिक नाइट्रोजन और बादल व नमी वाले मौसम में होता है।',
 'रोग प्रतिरोधी धान किस्में लगाएं, अत्यधिक नाइट्रोजन से बचें और उचित जल प्रबंधन रखें।'),

('disease', 15, 'te', 'వరి గోధుమ మచ్చ తెగులు',
 'ఆకులపై పసుపు అంచులతో కూడిన గుండ్రని ముదురు గోధుమ రంగు మచ్చలు మరియు గింజలపై రంగు మారడం కనిపిస్తుంది.',
 'బైపోలారిస్ ఒరైజే శిలీంధ్రం వల్ల ముఖ్యంగా పోషక లోపం ఉన్న నేలల్లో వస్తుంది.',
 'శుభ్రమైన విత్తనాలు వాడాలి, పొటాషియం మరియు జింక్ లోపాలను సరిచేయాలి మరియు సమతుల్య నీటి పారుదల పాటించాలి.'),
('disease', 15, 'hi', 'धान का भूरा धब्बा रोग',
 'पत्तियों पर पीले किनारे वाले अंडाकार गहरे भूरे धब्बे बनते हैं और दाने बदरंग हो जाते हैं।',
 'बाइपोलरिस ओराइजी फफूंद के कारण पोषक तत्वों (विशेषकर पोटाश व जिंक) की कमी वाली मिट्टी में अधिक होता है।',
 'स्वस्थ बीज का उपयोग करें, मिट्टी में पोटाश व जिंक की कमी दूर करें और उचित सिंचाई प्रबंधन करें।'),

('disease', 16, 'te', 'ఆపిల్ స్కాబ్ తెగులు',
 'ఆకులపై ఆలివ్-ఆకుపచ్చ నుండి నల్లటి మచ్చలు మరియు పండ్లపై గరుకు మచ్చలు ఏర్పడి ఆకులు రాలతాయి.',
 'వెంటూరియా ఇనీక్వాలిస్ శిలీంధ్రం వల్ల వసంత వర్షాల్లో రాలిన ఆకుల నుండి వ్యాపిస్తుంది.',
 'రాలిన ఆకులను సేకరించి నాశనం చేయాలి, కొమ్మల కత్తిరింపుతో గాలి వెలుతురు పెంచాలి మరియు నిరోధక రకాలను పెంచాలి.'),
('disease', 16, 'hi', 'सेब का स्कैब रोग',
 'पत्तियों पर जैतूनी-हरे से गहरे मखमली धब्बे और फलों पर खुरदुरे दाग बनते हैं।',
 'वेंटुरिया इनएक्वलिस फफूंद के कारण वसंत की बारिश में गिरी हुई पत्तियों से फैलता है।',
 'गिरे हुए पत्तों को इकट्ठा कर नष्ट करें, छंटाई कर हवा का प्रवाह बढ़ाएं और प्रतिरोधी किस्में उगाएं।')
ON DUPLICATE KEY UPDATE
    translated_name = VALUES(translated_name),
    translated_description = VALUES(translated_description),
    translated_causes = VALUES(translated_causes),
    translated_prevention = VALUES(translated_prevention);

-- ----------------------------------------------------------------------------
-- Symptoms
-- ----------------------------------------------------------------------------
INSERT INTO symptoms (id, symptom_name) VALUES
(1, 'Concentric target-like brown/black leaf spots'),
(2, 'Water-soaked dark lesions on leaves or stems'),
(3, 'White moldy growth on leaf undersides'),
(4, 'Yellowing and premature dropping of lower leaves'),
(5, 'Upward curling and yellowing of leaf margins'),
(6, 'Stunted plant growth and flower/fruit drop'),
(7, 'Small dark spots with yellow halos on leaves'),
(8, 'Raised scabby or corky spots on fruit'),
(9, 'Long cigar-shaped gray-green lesions parallel to veins'),
(10, 'Powdery cinnamon-brown rust pustules on leaves'),
(11, 'Diamond/spindle-shaped lesions with gray centers'),
(12, 'Oval brown spots with discolored grains'),
(13, 'Olive-green velvety spots on leaves'),
(14, 'Healthy uniform green leaves with no lesions')
ON DUPLICATE KEY UPDATE symptom_name = VALUES(symptom_name);

-- Symptom Translations (te, hi)
INSERT INTO translations (entity_type, entity_id, language_code, translated_name) VALUES
('symptom', 1, 'te', 'ఆకులపై వలయాల ఆకారంలో గోధుమ/నలుపు మచ్చలు'),
('symptom', 1, 'hi', 'पत्तियों पर छल्लेदार भूरे या काले धब्बे'),
('symptom', 2, 'te', 'ఆకులు లేదా కాండంపై నీటిలో నానినట్లు ఉండే ముదురు మచ్చలు'),
('symptom', 2, 'hi', 'पत्तियों या तनों पर पानी से भीगे गहरे धब्बे'),
('symptom', 3, 'te', 'ఆకు అడుగు భాగంలో తెల్లని బూజు వంటి పెరుగుదల'),
('symptom', 3, 'hi', 'पत्ती की निचली सतह पर सफेद फफूंद जैसा जमाव'),
('symptom', 4, 'te', 'కింది ఆకులు పసుపు రంగులోకి మారి ముందుగా రాలిపోవడం'),
('symptom', 4, 'hi', 'निचली पत्तियों का पीला पड़ना और समय से पहले झड़ना'),
('symptom', 5, 'te', 'ఆకుల అంచులు పైకి ముడుచుకోవడం మరియు పసుపు రంగు మారడం'),
('symptom', 5, 'hi', 'पत्तियों के किनारों का ऊपर मुड़ना और पीला पड़ना'),
('symptom', 6, 'te', 'మొక్క ఎదుగుదల ఆగిపోవడం మరియు పూత/పిందె రాలడం'),
('symptom', 6, 'hi', 'पौधे की बढ़वार रुकना और फूल या फल झड़ना'),
('symptom', 7, 'te', 'ఆకులపై పసుపు వలయంతో చిన్న ముదురు మచ్చలు'),
('symptom', 7, 'hi', 'पत्तियों पर पीले घेरे के साथ छोटे गहरे धब्बे'),
('symptom', 8, 'te', 'పండ్లపై ఉబ్బిన లేదా గరుకు మచ్చలు'),
('symptom', 8, 'hi', 'फलों पर उभरे हुए खुरदुरे धब्बे'),
('symptom', 9, 'te', 'ఈనెలకు సమాంతరంగా పొడవైన బూడిద-ఆకుపచ్చ మచ్చలు'),
('symptom', 9, 'hi', 'शिराओं के समानांतर लंबे सलेटी-हरे धब्बे'),
('symptom', 10, 'te', 'ఆకులపై గోధుమ రంగు తుప్పు పొక్కులు'),
('symptom', 10, 'hi', 'पत्तियों पर भूरे रंग के चूर्णी रतुआ दाने'),
('symptom', 11, 'te', 'మధ్యలో బూడిద రంగుతో వజ్రం ఆకారపు మచ్చలు'),
('symptom', 11, 'hi', 'सलेटी केंद्र वाले हीरे के आकार के धब्बे'),
('symptom', 12, 'te', 'అండాకార గోధుమ మచ్చలు మరియు రంగు మారిన గింజలు'),
('symptom', 12, 'hi', 'अंडाकार भूरे धब्बे और बदरंग दाने'),
('symptom', 13, 'te', 'ఆకులపై ఆలివ్-ఆకుపచ్చ మఖ్మల్ వంటి మచ్చలు'),
('symptom', 13, 'hi', 'पत्तियों पर जैतूनी-हरे मखमली धब्बे'),
('symptom', 14, 'te', 'ఎలాంటి మచ్చలు లేకుండా సమాన ఆకుపచ్చ ఆకులు'),
('symptom', 14, 'hi', 'बिना किसी धब्बे के समान हरी और स्वस्थ पत्तियां')
ON DUPLICATE KEY UPDATE translated_name = VALUES(translated_name);

-- ----------------------------------------------------------------------------
-- Disease <-> Symptom mappings
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO disease_symptoms (disease_id, symptom_id) VALUES
(1, 1), (1, 4),
(2, 2), (2, 3), (2, 4),
(3, 2), (3, 7), (3, 8),
(4, 5), (4, 6),
(5, 14),
(6, 1), (6, 4),
(7, 2), (7, 3),
(8, 14),
(9, 2), (9, 7), (9, 8),
(10, 14),
(11, 9),
(12, 10),
(13, 14),
(14, 11),
(15, 12),
(16, 13), (16, 8);

-- ----------------------------------------------------------------------------
-- Multilingual Management Recommendations (en, te, hi)
-- ----------------------------------------------------------------------------
INSERT INTO recommendations (disease_id, recommendation_text, language) VALUES
-- Disease 1: Tomato Early Blight
(1, 'Prune and safely dispose of severely affected lower leaves away from the field. Apply organic mulch around the base to prevent soil splash, switch to morning drip or furrow irrigation, and consult your local Krishi Vigyan Kendra (KVK) before applying any approved fungicide.', 'en'),
(1, 'తీవ్రంగా తెగులు సోకిన కింది ఆకులను కత్తిరించి పొలానికి దూరంగా నాశనం చేయండి. మట్టి తుంపర్లు పడకుండా మొక్కల చుట్టూ ఎండు గడ్డి మల్చింగ్ వేయండి, ఉదయం వేళల్లో డ్రిప్ ద్వారా నీరు ఇవ్వండి. ఏదైనా శిలీంధ్ర నాశిని వాడే ముందు సమీప కృషి విజ్ఞాన కేంద్రం (KVK) నిపుణులను సంప్రదించండి.', 'te'),
(1, 'अधिक संक्रमित निचली पत्तियों को तोड़कर खेत से दूर नष्ट करें। मिट्टी की छींटों को रोकने के लिए पौधों के पास पलवार (मल्चिंग) बिछाएं, सुबह के समय जड़ों के पास सिंचाई करें और किसी भी स्वीकृत फफूंदनाशी के उपयोग से पहले नजदीकी कृषि विज्ञान केंद्र (KVK) से सलाह लें।', 'hi'),

-- Disease 2: Tomato Late Blight
(2, 'Isolate and remove heavily blighted plants immediately to slow spore spread. Improve row ventilation, stop overhead sprinkling, and seek immediate guidance from an agricultural officer for locally recommended protective sprays.', 'en'),
(2, 'వ్యాధి తీవ్రంగా ఉన్న మొక్కలను వెంటనే వేరు చేసి తొలగించండి. మొక్కల మధ్య గాలి ఆడేలా చూడండి, పైనుంచి నీరు చల్లడం ఆపండి మరియు స్థానిక వ్యవసాయ అధికారి సూచన మేరకు తక్షణ రక్షణ చర్యలు తీసుకోండి.', 'te'),
(2, 'बीजाणुओं के फैलाव को रोकने के लिए गंभीर रूप से संक्रमित पौधों को तुरंत हटा दें। पंक्तियों में हवा का संचार बढ़ाएं, ऊपर से सिंचाई बंद करें और स्थानीय कृषि अधिकारी से अनुशंसित सुरक्षात्मक उपाय पूछें।', 'hi'),

-- Disease 3: Tomato Bacterial Spot
(3, 'Avoid handling wet foliage to prevent mechanical transmission. Sanitize pruning shears with diluted bleach or alcohol between plants, remove badly spotted debris, and consult local extension specialists regarding copper-based bactericide suitability.', 'en'),
(3, 'ఆకులు తడిగా ఉన్నప్పుడు మొక్కలను తాకకండి. కత్తిరింపు కత్తెరలను ప్రతి మొక్క తర్వాత శుభ్రపరచండి, వ్యాధి సోకిన ఆకులను తొలగించండి మరియు స్థానిక వ్యవసాయ నిపుణుల సలహా తీసుకోండి.', 'te'),
(3, 'गीली पत्तियों को छूने से बचें ताकि जीवाणु न फैलें। कटाई के औजारों को समय-समय पर साफ करें और उपयुक्त प्रबंधन के लिए कृषि विशेषज्ञ से परामर्श लें।', 'hi'),

-- Disease 4: Tomato Yellow Leaf Curl Virus
(4, 'Uproot and bag infected young plants to reduce virus reservoirs. Control whitefly populations using yellow sticky traps and recommended integrated pest management (IPM) practices; consult an agronomist for resistant hybrid options next season.', 'en'),
(4, 'తెగులు సోకిన చిన్న మొక్కలను జాగ్రత్తగా పీకి నాశనం చేయండి. పసుపు జిగురు అట్టలు మరియు సమగ్ర సస్యరక్షణ (IPM) పద్ధతులతో తెల్లదోమను నియంత్రించండి. వచ్చే సీజన్‌లో నిరోధక విత్తన రకాల కోసం నిపుణులను సంప్రదించండి.', 'te'),
(4, 'संक्रमित छोटे पौधों को उखाड़कर नष्ट करें ताकि विषाणु आगे न फैले। पीले चिपचिपे ट्रैप और समेकित कीट प्रबंधन (IPM) से सफेद मक्खी को नियंत्रित करें।', 'hi'),

-- Disease 5: Tomato Healthy
(5, 'Your tomato foliage looks healthy. Continue balanced nutrition, drip irrigation at the root zone, weed management, and weekly leaf inspection.', 'en'),
(5, 'మీ టమాటా మొక్క ఆరోగ్యంగా కనిపిస్తోంది. సమతుల్య ఎరువులు, వేరు భాగంలో డ్రిప్ నీటిపారుదల మరియు వారానికి ఒకసారి ఆకుల పరిశీలన కొనసాగించండి.', 'te'),
(5, 'आपका टमाटर का पौधा स्वस्थ दिखाई देता है। संतुलित पोषण, जड़ों के पास सिंचाई और साप्ताहिक निरीक्षण जारी रखें।', 'hi'),

-- Disease 6: Potato Early Blight
(6, 'Ensure adequate potassium and nitrogen nutrition so plants tolerate foliar stress. Remove lower blighted leaves where practical and consult local extension guidelines if lesions spread rapidly toward upper canopy.', 'en'),
(6, 'మొక్కలకు తగినంత పొటాషియం మరియు నత్రజని అందేలా చూడండి. కింది పాత వ్యాధిగ్రస్త ఆకులను తొలగించండి మరియు తెగులు పై ఆకులకు వ్యాపిస్తే వ్యవసాయ అధికారిని సంప్రదించండి.', 'te'),
(6, 'पौधों की सहनशक्ति के लिए संतुलित पोटाश और नाइट्रोजन दें। यदि धब्बे ऊपरी पत्तियों तक तेजी से बढ़ें तो कृषि विस्तार केंद्र से सलाह लें।', 'hi'),

-- Disease 7: Potato Late Blight
(7, 'Act promptly during cool, wet weather: ensure ridges drain well, rogue out severely infected plants, avoid harvesting tubers while wet, and contact your local KVK for region-approved late blight management.', 'en'),
(7, 'చల్లని వర్షపు వాతావరణంలో వెంటనే చర్య తీసుకోండి: పొలంలో నీరు నిలవకుండా చూడండి, తీవ్రంగా సోకిన మొక్కలను తొలగించండి మరియు సమీప KVK నిపుణుల సూచన తీసుకోండి.', 'te'),
(7, 'ठंडे और नम मौसम में तुरंत कदम उठाएं: खेत में जल निकासी सुधारें, अत्यधिक संक्रमित पौधों को हटाएं और स्थानीय KVK से अनुमोदित प्रबंधन पूछें।', 'hi'),

-- Disease 8: Potato Healthy
(8, 'Potato foliage appears healthy. Keep soil ridges well-mounded to protect developing tubers and monitor lower leaves after rainfall.', 'en'),
(8, 'బంగాళాదుంప ఆకులు ఆరోగ్యంగా ఉన్నాయి. దుంపల రక్షణకు బోదెలపై మట్టి ఎగదోస్తూ, వర్షం తర్వాత ఆకులను పరిశీలిస్తూ ఉండండి.', 'te'),
(8, 'आलू की पत्तियां स्वस्थ हैं। कंदों की सुरक्षा के लिए मेड़ों पर मिट्टी ठीक रखें और बारिश के बाद पत्तियों की जांच करते रहें।', 'hi'),

-- Disease 9: Pepper Bell Bacterial Spot
(9, 'Avoid overhead watering and field work when foliage is wet. Remove infected plant debris at season end, rotate with non-pepper crops, and consult extension specialists for local management protocols.', 'en'),
(9, 'ఆకులు తడిగా ఉన్నప్పుడు పొలంలో పనిచేయకండి మరియు పైనుంచి నీరు చల్లకండి. పంట తర్వాత వ్యర్థాలను తొలగించి, తదుపరి సీజన్‌లో పంట మార్పిడి చేయండి.', 'te'),
(9, 'गीली फसल में काम करने और ऊपर से पानी देने से बचें। फसल के बाद अवशेष साफ करें और गैर-मिर्च फसलों के साथ फसल चक्र अपनाएं।', 'hi'),

-- Disease 10: Pepper Bell Healthy
(10, 'Bell pepper leaves look healthy. Maintain uniform irrigation, good drainage, and regular scouting for aphids or thrips.', 'en'),
(10, 'క్యాప్సికం ఆకులు ఆరోగ్యంగా ఉన్నాయి. క్రమమైన నీటిపారుదల, మంచి నీటి పారుదల మరియు పురుగుల పరిశీలన కొనసాగించండి.', 'te'),
(10, 'शिमला मिर्च की पत्तियां स्वस्थ हैं। नियमित सिंचाई, अच्छा जल निकासी प्रबंधन और कीट निगरानी बनाए रखें।', 'hi'),

-- Disease 11: Corn Northern Leaf Blight
(11, 'If lesions appear early before tasseling on susceptible hybrids, contact an agricultural extension officer for threshold-based management. Plan resistant hybrids and residue management for the next season.', 'en'),
(11, 'పూత దశకు ముందే మచ్చలు కనిపిస్తే వ్యవసాయ అధికారి సలహా తీసుకోండి. వచ్చే సీజన్‌లో నిరోధక హైబ్రిడ్ విత్తనాలు మరియు పంట అవశేష నిర్వహణ పాటించండి.', 'te'),
(11, 'यदि फूल आने से पहले ही धब्बे दिखें तो कृषि अधिकारी से सलाह लें। अगले मौसम में प्रतिरोधी संकर किस्में और अवशेष प्रबंधन अपनाएं।', 'hi'),

-- Disease 12: Corn Common Rust
(12, 'Mild rust on older leaves rarely requires intervention on tolerant hybrids; monitor upper ear leaves and consult your local agronomist if pustules spread heavily before grain fill.', 'en'),
(12, 'కింది ఆకులపై స్వల్ప తుప్పు ఉంటే సాధారణంగా పెద్ద నష్టం ఉండదు. కంకి దగ్గర పై ఆకులకు ఎక్కువగా వ్యాపిస్తే నిపుణులను సంప్రదించండి.', 'te'),
(12, 'निचली पत्तियों पर हल्का रतुआ सहिष्णु किस्मों में कम नुकसान करता है; यदि ऊपरी पत्तियों पर तेजी से बढ़े तो कृषि विशेषज्ञ से सलाह लें।', 'hi'),

-- Disease 13: Corn Healthy
(13, 'Maize foliage looks healthy. Continue regular irrigation during flowering and grain-filling stages and keep rows weed-free.', 'en'),
(13, 'మొక్కజొన్న ఆకులు ఆరోగ్యంగా ఉన్నాయి. పూత మరియు గింజ పట్టే దశల్లో క్రమమైన నీరు అందించి కలుపు లేకుండా చూడండి.', 'te'),
(13, 'मक्के की पत्तियां स्वस्थ हैं। फूल और दाना भरने की अवस्था में नियमित सिंचाई व खरपतवार नियंत्रण बनाए रखें।', 'hi'),

-- Disease 14: Rice Blast
(14, 'Stop excess nitrogen top-dressing immediately if leaf blast appears. Maintain shallow standing water rather than drying and re-flooding, clear bund weeds, and consult your local agriculture officer for approved blast management.', 'en'),
(14, 'అగ్గి తెగులు కనిపిస్తే వెంటనే అధిక నత్రజని ఎరువులు వేయడం ఆపండి. పొలంలో తగినంత నీటి మట్టాన్ని నిలకడగా ఉంచండి, గట్లపై కలుపు తీయండి మరియు వ్యవసాయ అధికారి సూచన తీసుకోండి.', 'te'),
(14, 'पत्ती झोंका दिखते ही अतिरिक्त नाइट्रोजन देना बंद करें। खेत में स्थिर उथला पानी बनाए रखें, मेड़ों के खरपतवार साफ करें और कृषि अधिकारी से अनुमोदित उपचार पूछें।', 'hi'),

-- Disease 15: Rice Brown Spot
(15, 'Correct soil fertility imbalances—especially potassium, zinc, and organic matter—and avoid prolonged moisture stress. Use treated, clean seed in upcoming seasons.', 'en'),
(15, 'నేలలో పొటాషియం, జింక్ మరియు సేంద్రియ పోషకాల లోపాన్ని సరిచేయండి. పొలం ఎండిపోకుండా చూసి, వచ్చే పంటలో శుభ్రమైన విత్తనాలు వాడండి.', 'te'),
(15, 'मिट्टी में पोटाश, जिंक और जैविक तत्वों की कमी सुधारें तथा पानी की कमी न होने दें। अगली फसल में स्वच्छ व उपचारित बीज उपयोग करें।', 'hi'),

-- Disease 16: Apple Scab
(16, 'Collect and compost or bury fallen infected leaves to break the overwintering cycle. Prune crowded branches to speed leaf drying after rain and seek local horticulture advice for protective schedules.', 'en'),
(16, 'రాలిన వ్యాధిగ్రస్త ఆకులను సేకరించి నాశనం చేయండి. వర్షం తర్వాత ఆకులు త్వరగా ఆరేలా కొమ్మలను కత్తిరించండి మరియు ఉద్యానవన అధికారుల సలహా తీసుకోండి.', 'te'),
(16, 'गिरी हुई संक्रमित पत्तियों को एकत्र कर नष्ट करें। बारिश के बाद पत्तियां जल्दी सूखने के लिए छंटाई करें और बागवानी अधिकारी से सलाह लें।', 'hi');
