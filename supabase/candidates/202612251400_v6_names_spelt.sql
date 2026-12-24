-- REPLACED by 202612252300_v6_names_joined.sql (P125, 24 Dec 2026: one file). NEVER APPLY THIS ONE; it was never applied to a hosted database. Kept for reading.
-- CANDIDATE, NOT APPLIED. Coach Plus V6, privacy S1 before real families (QA-DEF-13722, 13737, 13739; V6-R-27, AGENTS.md A8; 05-DECISIONS.md section 19). After 202612251000, which is live and stays as it is.
-- Other spellings of one name that went out unasked. They are ASKED, never refused, by the functions that ask already: no table of data, no right and no public function changes; the six functions below that are there already keep their arguments.
-- 1. One script (name_spelt): Riya and Ria, Shreya and Shriya, Zahra and Zara, Dhriti and Dhruti, उज्ज्वल and उज्जवल. Two whole words only: "diary" is not asked about beside a Diya.
-- 2. The list in English, the message in Devanagari, and the other way round (name_rough, the way 'loose'): नम्रता, रम्या, ओंकार, स्वयं (a nasal in front of a consonant or at the end), रौनक and Ronak, हृदय, आयशा, रिया and Rhea.
-- 3. A table of about 200 names whose English spelling does not follow the sound (John, Grace, Mohammed; QA-DEF-13739), with their spellings in Hindi, Malayalam, Tamil, Bengali and Punjabi: the name as it stands or with a known ending. And -inder (Balwinder, ਬਲਵਿੰਦਰ).
-- Safe with any app: an app before it that does not know such a word is answered P0409 and asks through v6_words_to_ask. Re-runnable. To take it back: run name_sound, name_rough, name_forms, name_first, name_looks and name_check of 202612251000 again.
-- How a word sounds. Same as soundOf().
create or replace function coach_private.name_sound(w text) returns text language plpgsql immutable set search_path = '' as $$
begin
  if w !~ '[\u0900-\u109F\u1780-\u17FF]' then
    w := regexp_replace(replace(replace(replace(regexp_replace(w, '^rhea', 'riya'), 'ph', 'f'), 'ck', 'k'), 'x', 'ks'), '([bdgjkst])h', '\1', 'g');
    return regexp_replace(regexp_replace(replace(regexp_replace(replace(w, 'ee', 'i'), 'oo|ou', 'u', 'g'), 'w', 'v'), '([^0-9])\1+', '\1', 'g'), 'y$', 'i');
  end if;
  if w ~ '[\u0980-\u0D7F]' then
    w := (select string_agg(case when c not in (U&'\09F0', U&'\09F1') and ascii(c) between 2432 and 3455 then chr(2304 + ascii(c) % 128) else c end, '' order by o) from regexp_split_to_table(w, '') with ordinality u(c, o));
  end if;
  w := translate(w, $from$ीूईऊॆऎॊऒॅऍॉऑैौऐऔँंशषणऩऱळऴ॰ৰৱ$from$, $to$िुइउेएोओेएोओेोएओंंससननरललंरव$to$);
  w := replace(replace(regexp_replace(regexp_replace(w, '[\u093C\u093D\u0903\u0971]', '', 'g'), 'म्$', 'ं'), 'ृ', '्रि'), 'ऋ', 'रि');
  return regexp_replace(regexp_replace(regexp_replace(w, '[ङञणनऩम]्(?=[क-ह])', 'ं', 'g'), '([क-ह])्\1', '\1', 'g'), '्$', '');
end $$;
-- The usual other spellings of one name, from how it sounds. Same as speltOf() and speltAlike().
create or replace function coach_private.name_spelt(a text) returns text language sql immutable set search_path = '' as $$
  select case when a ~ '[\u0900-\u109F\u1780-\u17FF]' then replace(a, U&'\094D', '')
    else regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(a, 'aye(?=[^aeiou])', 'ai', 'g'), '[ei]y(?=a)', 'i', 'g'), 'ay(?=a)', 'ai', 'g'), '([aeiou])h(?=[^aeiou])', '\1', 'g'), '^(.{3,})ah$', '\1a'), '([bdgkmpt])ru(?=[dkst])', '\1ri', 'g'), '([a-z])\1+', '\1', 'g') end
$$;
create or replace function coach_private.name_spelt_alike(a text, b text) returns boolean language sql immutable set search_path = '' as $$
  select x = coach_private.name_spelt(b) and case when a ~ '[\u0900-\u109F\u1780-\u17FF]' then char_length(x) >= 4 else char_length(x) >= 3 and greatest(char_length(a), char_length(b)) >= 4 end from (select coach_private.name_spelt(a) x) s
$$;
-- Names whose English spelling does not follow the sound, each with its usual spellings in the Indian scripts, in the form of name_canon. Same as ENGLISH_NAMES in src/shared/englishNames.ts; a test compares them.
create or replace function coach_private.name_english_list() returns text language sql immutable set search_path = '' as $$ select $table$|aaron आरोन എയ്റണ് ஆரோன்|abdullah अब्दूल्ला അബ്ദുള്ള அப்துல்லா আব্দূল্লাহ|abigail एबीगेल|abraham अब्राहम എബ്രഹാം ஆபிரகாம் আব্রাহাম|adam एडम ആദം ஆதாம் অ্যাডাম|agnes एग्नेस|ahamed अहमद അഹമ്മദ് அகமது আহমেদ|ahmad अहमद അഹമ്മദ് அகமது আহমেদ|ahmed अहमद അഹമ്മദ് அகமது আহমেদ|albert अल्बर्ट|alex एलेक्स अलेक्स അലക്സ് அலெக்ஸ் অ্যালেক্স|alexander अलेक्जेंडर അലക്സാണ്ടര് அலெக்சாண்டர் আলেকজান্ডার|alice एलीस ऐलीस ആലീസ് ஆலிஸ் অ্যালীস ਐਲੀਸ|alis एलीस ऐलीस ആലീസ് ஆலிஸ் অ্যালীস ਐਲੀਸ|amy एमी|andrea एंड्रीया|andrew एंड्रयू ആന്ഡ്രൂ ஆண்ட்ரூ অ্যান্ড্রূ|angel एंजेल एंजल എയ്ഞ്ചല് ஏஞ்சல் অ্যাঞ্জেল|angela एंजेला ആഞ്ചല ஏஞ்சலா অ্যাঞ্জেলা|ann ऐन ആന് ஆன் অ্যান एन|anne ऐन ആന് ஆன் অ্যান|annie एनी ആനി ஆனி অ্যানী|anthony एंथनी एंथोनी ആന്റണി அந்தோணி অ্যান্থনী|antony एंटनी ആന്റണി அந்தோணி|arthur आर्थर|austin आॅस्टीन|avan आवां|banteidor बानतेइदोर|benjamin बेंजामीन ബെഞ്ചമിന് பெஞ்சமின் বেঞ্জামীন|blessy ब्लेसी ബ്ലെസി பிளெஸ்ஸி|brian ब्रायन ബ്രയാന് பிரையன் ব্রাযান|caleb केलेब|carol कैरल|caroline कैरोलीन കരോളിന് கரோலின் ক্যারোলীন|catharine कैथरीन കാതറിന് கேத்தரின் ক্যাথরীন ਕੈਥਰੀਨ|catherine कैथरीन കാതറിന് கேத்தரின் ক্যাথরীন ਕੈਥਰੀਨ|cathy कैथी|cecilia सेसीलीया|celine सेलीन സെലിന് செலின் সেলীন|chaoba चाओबा|charles चार्ल्स ചാള്സ് சார்லஸ் চার্লস ਚਾਰਲਸ|charlotte शार्लोट ഷാര്ലറ്റ് சார்லட் শার্লট शार्लट|chloe क्लोई ക്ലോയി குளோயி ক্লোযী|chris क्रीस ക്രിസ് கிறிஸ் ক্রীস|christeena क्रीस्टीना ക്രിസ്റ്റീന கிறிஸ்டினா ক্রীস্টীনা ਕ੍ਰੀਸਟੀਨਾ|christian क्रीश्चीयन ക്രിസ്റ്റ്യന് கிறிஸ்டியன் ক্রীশ্চীযান|christina क्रीस्टीना ക്രിസ്റ്റീന கிறிஸ்டினா ক্রীস্টীনা ਕ੍ਰੀਸਟੀਨਾ|christopher क्रीस्टोफर ക്രിസ്റ്റഫര് கிறிஸ்டோபர் ক্রীস্টোফার|christy क्रीस्टी ക്രിസ്റ്റി கிறிஸ்டி ক্রীস্টী|claire क्लेयर|clara क्लारा ക്ലാര கிளாரா ক্লারা|cynthia सींथीया സിന്തിയ சிந்தியா সীনথীযা|cyrus साइरस|daisy डेजी|danial डेनीयल डैनीयल ഡാനിയേല് டேனியல் ড্যানীযেল ਡੈਨੀਅਲ|daniel डेनीयल डैनीयल ഡാനിയേല് டேனியல் ড্যানীযেল ਡੈਨੀਅਲ|darius डेरीयस दारीयस|david डेवीड ഡേവിഡ് டேவிட் ডেভীড ਡੇਵੀਡ|dawid डेवीड ഡേവിഡ് டேவிட் ডেভীড ਡੇਵੀਡ|denise डेनीस|diana डायना ഡയാന டயானா ডাযানা|dinshaw दीनशॉ|dylan डीलन|edward एडवर्ड എഡ്വേര്ഡ് எட்வர்ட் এডওযার্ড|edwin एडवीन എഡ്വിന് எட்வின் এডউইন|elaine एलेन|elizabeth एलीजाबेथ എലിസബത്ത് எலிசபெத் এলীজাবেথ ਐਲੀਜਾਬੈਥ|esther एस्थर एस्तेर|evelyn एवलीन|florence फ्लोरेंस|francis फ्रांसीस ഫ്രാന്സിസ് பிரான்சிஸ் ফ্রান্সীস|gabriel गैब्रीयल|geoffrey जेफ्री|george जॉर्ज ജോര്ജ് ஜார்ஜ் জর্জ ਜਾਰਜ|gerald जेराल्ड|grace ग्रेस ഗ്രേസ് கிரேஸ் গ্রেস ਗ੍ਰੇਸ|gregory ग्रेगरी|hamza हमजा ഹംസ ஹம்சா হামজা|harold हेरोल्ड|harry हैरी ഹാരി ஹாரி হ্যারী|helen हेलेन हेलन|hishey हीशे|husain हूसैन ഹുസൈന് உசேன் হোসাইন|hussain हूसैन ഹുസൈന് உசேன் হোসাইন|hussein हूसैन ഹുസൈന് உசேன் হোসাইন|irene आइरीन|isaac आइजक ഐസക് ஐசக் আইজ্যাক आइजैक|issac आइजक ഐസക് ஐசக் আইজ্যাক|ivy आइवी|jack जैक|jackson जैक्सन|jacob जेकब जैकब ജേക്കബ് ஜேக்கப் জ্যাকব ਜੈਕਬ|jakob जेकब जैकब ജേക്കബ് ஜேக்கப் জ্যাকব ਜੈਕਬ|james जेंस ജെയിംസ് ஜேம்ஸ் জেমস ਜੇਮਸ|jane जेन|janet जेनेट|jasmine जैस्मीन|jason जेसन ജെയ്സണ് ஜேசன் জেসন|jean जीन|jeffrey जेफरी ജെഫ്രി ஜெப்ரி জেফ্রী|jehangir जहांगीर|jennifer जेनीफर ജെന്നിഫര് ஜெனிபர் জেনীফার|jhon जॉन जोन ജോണ് ஜான் জন ਜੌਨ|joan जोआन|joel जोएल ജോയല് ஜோயல் জোযেল|john जॉन जोन ജോണ് ஜான் জন ਜੌਨ|johnson जॉनसन|johny जॉन जोन ജോണ് ஜான் জন ਜੌਨ|jon जॉन जोन ജോണ് ஜான் জন ਜੌਨ|jose जोस ജോസ് ஜோஸ்|joseph जोसेफ जोसफ ജോസഫ് ஜோசப் জোসেফ ਜੋਸਫ|josephine जोसेफीन|joshua जोशूआ ജോഷ്വ யோசுவா জোশূযা ਜੋਸੂਆ|joyce जॉयस|jude जूड ജൂഡ് ஜூட் জূড|julie जूली ജൂലി ஜூலி জূলী|karen कैरन करेन|kate केट|katherine कैथरीन കാതറിന് கேத்தரின் ক্যাথরীন ਕੈਥਰੀਨ|kathryn कैथरीन കാതറിന് கேத்தரின் ক্যাথরীন ਕੈਥਰੀਨ|keith कीथ|khurshed खूर्शीद|kristina क्रीस्टीना ക്രിസ്റ്റീന கிறிஸ்டினா ক্রীস্টীনা ਕ੍ਰੀਸਟੀਨਾ|lalrinpuii लालरीनपूई|lawrence लॉरेंस ലോറന്സ് லாரன்ஸ் লরেন্স|leah लीआ लीया ലിയ லியா|lekshmi लक्ष्मी ലക്ഷ്മി|leksmi लक्ष्मी ലക്ഷ്മി|leo लीयो|louis लूइस|lucy लूसी ലൂസി லூசி লূসী|luke ल्यूक ലൂക്ക് லூக் লূক|malsawma मालसोमा|mark मार्क മാര്ക്ക് மார்க் মার্ক|mary मैरी मेरी മേരി மேரி মেরী ਮੈਰੀ|maryam मरीयम|mason मेसन|mathew मैथ्यू മാത്യു மேத்யூ ম্যাথীউ ਮੈਥੀਊ|mathews मैथ्यू മാത്യു மேத்யூ ম্যাথীউ ਮੈਥੀਊ|matthew मैथ्यू മാത്യു மேத்யூ ম্যাথীউ ਮੈਥੀਊ|max मैक्स|mehernaz मेहरनाज|michael माइकल മൈക്കിള് மைக்கேல் মাইকেল ਮਾਈਕਲ|micheal माइकल മൈക്കിള് மைக்கேல் মাইকেল ਮਾਈਕਲ|michelle मीशेल മിഷേല് மிஷல் মীশেল|mitchell मीशेल മിച്ചല് மிட்செல் মীচেল|mohamad मोहंमद മുഹമ്മദ് முகமது মোহাম্মদ|mohamed मोहंमद മുഹമ്മദ് முகமது মোহাম্মদ|mohammad मोहंमद മുഹമ്മദ് முகமது মোহাম্মদ|mohammed मोहंमद മുഹമ്മദ് முகமது মোহাম্মদ|muhammad मूहंमद മുഹമ്മദ് முகம்மது মূহাম্মদ|muhammed मोहंमद മുഹമ്മദ് முகமது মোহাম্মদ|nancy नैंसी നാന്സി நான்சி ন্যান্সী|naomi नाओमी नेओमी|natalie नताली നതാലി நடாலி নাটালী|nathan नेथन|neiphiu नेफीयू|nelson नेल्सन|nergish नरगीस|nichole नीकोल നിക്കോള് நிக்கோல் নীকোল ਨੀਕੋਲ|nicole नीकोल നിക്കോള് நிக்கோல் নীকোল ਨੀਕੋਲ|noah नोआ നോഹ நோவா নোযা|oliver ओलीवर ഒലിവര് ஆலிவர் অলীভার|olivia ओलीवीया ഒലിവിയ ஒலிவியா অলীভীযা|omar उमर ഒമര് உமர் ওমর|patrick पैट्रीक പാട്രിക് பேட்ரிக் প্যাট্রীক|paul पॉल പോള് பால் পল ਪੌਲ|pervez परवेज|peter पीटर പീറ്റര് பீட்டர் পীটার ਪੀਟਰ|pheroze फीरोज|rachel रेचल റേച്ചല് ரேச்சல் রেচেল|reuben रूबेन റൂബന് ரூபன்|robert रॉबर्ट റോബര്ട്ട് ராபர்ட் রবার্ট|roger रोजर|rohinton रोहींटन|rose रोज रोज റോസ് ரோஸ் রোজ ਰੋਜ|ruben रूबेन റൂബന് ரூபன்|rustom रूस्तम|samuel सैमूअल सैमूएल സാമുവല് சாமுவேல் স্যামূযেল|sean शॉन ഷോണ് ஷான் শন|sebastian सेबेस्टीयन|shane शेन|sharon शेरोन शैरन|shaun शॉन ഷോണ് ஷான் শন|sheryl शेरील|shirley शर्ली|simon साइमन സൈമണ് சைமன் সাইমন ਸਾਈਮਨ|sophie सोफी സോഫി சோபி সোফী|sreelekshmi श्रीलक्ष्मी ശ്രീലക്ഷ്മി|stanley स्टेनली|stephan स्टीफन സ്റ്റീഫന് ஸ்டீபன் স্টীফেন ਸਟੀਫਨ|stephen स्टीफन സ്റ്റീഫന് ஸ்டீபன் স্টীফেন ਸਟੀਫਨ|steve स्टीव|steven स्टीवन സ്റ്റീവന് ஸ்டீவன் স্টীভেন|susan सूजन|sylvia सील्वीया|teresa टेरेसा തെരേസ தெரசா তেরেসা|theresa टेरेसा ത്രേസ്യ தெரசா তেরেসা|thomas थॉमस തോമസ് தாமஸ் থমাস ਥਾਮਸ|thresia टेरेसा ത്രേസ്യ தெரசா তেরেসা|tomas थॉमस തോമസ് தாமஸ் থমাস ਥਾਮਸ|tracy ट्रेसी|tyler टायलर|umar उमर ഒമര് உமர் ওমর|vanessa वैनेसा|victor वीक्टर വിക്ടര് விக்டர் ভীক্টর|vijayalekshmi वीजयलक्ष्मी വിജയലക്ഷ്മി|vincent वींसेंट വിന്സെന്റ് வின்சென்ட் ভীনসেন্ট|walter वाल्टर|william वीलीयम വില്യം வில்லியம் উইলীযাম|wilson वील्सन|xavier जेवीयर സേവ്യര് சேவியர் জেভীযার|yousef यूसूफ യൂസുഫ് யூசுப் ইউসূফ|yousuf यूसूफ യൂസുഫ് யூசுப் ইউসূফ|yusuf यूसूफ യൂസുഫ് யூசுப் ইউসূফ|zoe जोई സോയി சோயி জোযী|$table$ $$;
-- How those names begin, and with which other sounds their spellings do (George, जॉर्ज), so that the table is opened only for a name that can be in it. Made from the table; the test of the table fails when a name is missing here.
create or replace function coach_private.name_english_heads() returns text language sql immutable set search_path = '' as $$ select $heads$|aar |abd |abi |abr |ada |agn |aha |ahm |alb |ale |ali |amy |and |ang |ann |ant |art |aus |ava |ban |ben |ble |bri |cal |car |cat |cec s|cel s|cha |chl k|chr k|cla |cyn s|cyr s|dai |dan |dar |dav |daw |den |dia |din |dyl |edw |ela |eli |est |eve |flo |fra |gab |geo s|ger s|gra |gre |ham |har |hel |his |hus a|ire |isa |iss |ivy |jac |jak |jam |jan |jas |jea |jef |jeh |jen |jho |joa |joe |joh |jon |jos a|joy |jud |jul |kar |kat |kei |khu |kri |lal |law |lea |lek |leo |lou |luc |luk |mal |mar |mas |mat |max |meh |mic |mit |moh |muh |nan |nao |nat |nei |nel |ner |nic |noa |oli |oma |pat |pau |per |pet |phe |rac |reu |rob |rog |roh |ros |rub |rus |sam |sea |seb |sha |she |shi |sim |sop |sre |sta |ste |sus |syl |ter |the |tho |thr |tom |tra |tyl |uma m|van |vic |vij |vin |wal |wil a|xav s|you |yus |zoe |$heads$ $$;
create or replace function coach_private.name_english(k text) returns text[] language sql immutable set search_path = '' as $$
  select case when strpos(coach_private.name_english_heads(), '|' || left(k, 3) || ' ') > 0 then array_remove(string_to_array(split_part(split_part(coach_private.name_english_list(), '|' || k || ' ', 2), '|', 1), ' '), '') end
$$;
-- A rough form in Latin letters, for two scripts. Same as roughOf().
create or replace function coach_private.name_rough(w text, way text) returns text language plpgsql immutable set search_path = '' as $$
declare script text := coach_private.name_script(w); x text := w; loose boolean := way = 'loose';
begin
  if script = 'indian' then
    x := regexp_replace(x, '[\u0C02\u0C82\u0D02]$', 'म');
    if x ~ '[\u0980-\u0D7F]' then
      x := (select string_agg(case when c = U&'\09F0' then 'र' when c = U&'\09F1' then 'व' when c = U&'\0A70' then U&'\0902' when ascii(c) between 2432 and 3455 then chr(2304 + ascii(c) % 128) else c end, '' order by o) from regexp_split_to_table(x, '') with ordinality u(c, o));
    end if;
    x := regexp_replace(replace(replace(replace(regexp_replace(replace(x, 'ज्ञ', 'ग्य'), 'ट्चु(?=[क-ह])', 'क्ष्', 'g'), 'ट्च', 'क्ष'), U&'\0943', U&'\094D' || 'र' || U&'\093F'), 'ऋ', 'र' || U&'\093F'), '^ह\u094Dर', case when way = 'bare' then 'ह' || U&'\094D' || 'र' else 'र' end);
    x := case when loose then regexp_replace(replace(regexp_replace(regexp_replace(x, '(?:[\u0901\u0902]|म\u094D?)$', 'M'), '[\u0901\u0902]', 'M', 'g'), U&'\094C', U&'\094B'), '^औ', 'ओ') else regexp_replace(x, '[\u0901\u0902]$', '') end;
    x := replace(translate(translate(left(x, 1), $a$अआइईउऊएऍऎओऑऒऐऔ$a$, $b$aaiiuueeeoooEO$b$) || substr(x, 2), $c$ड़ढ़य़कखगघङचछजझञटठडढणतथदधनऩपफबभमयरऱलळऴवशषसहिीुूेॆॅोॊॉैौंँाः़्ऽॱअआइईएऍऎऐउऊओऑऒऔ$c$, $d$ddykkggnccjjnttddnttddnnppbbmyrrlllvssshiiuueeeoooyvnn------yyyyyyyyvvvvvv$d$), '-', '');
    x := replace(replace(x, 'E', 'ay'), 'O', 'av');
  elsif script = 'urdu' then
    x := case when x ~ '^[\u0627\u0622\u0623\u0625\u0639l]' then 'a' else '' end || replace(translate(regexp_replace(x, '[\u06C1\u0647\u0629\u06C3o]$', ''), $a$بپتٹثجچحخدڈذرڑزژسشصضطظعغفقکكگلمنںوؤہهھۃةیيىےئۓءاآأإlo$a$, $b$bpttsjchkddjrrjjsssjtj-gpkkkglmnnbbhh-hhyyyyyy------h$b$), '-', '');
  else
    if loose then x := regexp_replace(x, '[ao]u(?![aeiou])', 'o', 'g'); end if;
    x := regexp_replace(replace(regexp_replace(regexp_replace(x, '^rhea', 'riya'), '^(.{3,})ah$', '\1a'), 'x', 'ks'), 'chh?', 'C', 'g'); x := regexp_replace(x, 'nder(?![aeiou])', 'ndr', 'g');
    x := regexp_replace(regexp_replace(regexp_replace(replace(replace(x, 'sh', 's'), 'zh', 'l'), 'dny|^gn|jn', 'gy', 'g'), '^hr', 'r'), '([bdgjkpt])h', '\1', 'g');
    x := translate(x, 'cqCfzw', 'kkcpjv');
    x := regexp_replace(regexp_replace(regexp_replace(replace(replace(x, 'ee', 'i'), 'oo', 'u'), '([bdgkmpt])ru(?=[dkst])', '\1ri', 'g'), 'ao$|[oa][uv](?![aeiou])', 'av', 'g'), '[ae]i', 'ay', 'g'); x := replace(x, 'oi', 'oy');
    x := regexp_replace(replace(regexp_replace(x, 'i([ao])', 'iy\1', 'g'), 'ua', 'uva'), '([^aeiou])y$', '\1i');
    if loose then x := regexp_replace(regexp_replace(regexp_replace(x, '([mn])\1', '\1', 'g'), '[mn](?=[b-df-hj-np-tv-z])', 'M', 'g'), 'm$', 'M'); end if;
    x := replace(replace(regexp_replace(x, '^a+', 'A'), 'a', ''), 'A', 'a');
    if script = 'latin' and way = 'urdu' then x := translate(regexp_replace(regexp_replace(x, '^[ou]', 'ab'), '^[ie]', 'ay'), 'ouie', 'bbyy');
    elsif script = 'latin' and way = 'bare' then x := replace(translate(regexp_replace(x, '^[aeiou]+', 'A'), 'aeiou', ''), 'A', 'a'); end if;
  end if;
  if way <> 'bare' then x := regexp_replace(x, '([nmlM])h(?=[b-df-hj-np-tv-z])', '\1', 'g'); end if;
  if way = 'bengali' then x := replace(regexp_replace(x, '^y', 'j'), 'o', ''); end if;
  if way <> 'tamil' then x := replace(replace(x, 'gn', 'gy'), 'v', 'b'); end if;
  if way not in ('urdu', 'bare') then x := regexp_replace(x, '^[eiy]+', 'i'); end if;
  if loose then x := regexp_replace(x, 'M([mn])', '\1', 'g'); end if;
  x := regexp_replace(regexp_replace(replace(regexp_replace(replace(x, 'yi', 'y'), 'ye(?=[b-df-hj-np-tv-zM])', 'y', 'g'), 'ru', 'ri'), 'm(?=[bp])', 'n', 'g'), '([a-z])\1+', '\1', 'g');
  if way = 'tamil' then x := regexp_replace(regexp_replace(translate(x, 'ghdbjc', 'kktpss'), '([ktps])[iu](?=r)', '\1', 'g'), '([a-z])\1+', '\1', 'g'); end if;
  return x;
end $$;
-- The forms a word or a part of a name is compared in: with the way 'loose' next to 'indian'.
create or replace function coach_private.name_ways(w text) returns text[] language sql immutable set search_path = '' as $$ select case when w ~ '[\u0B80-\u0BFF]' then array['tamil'] when w ~ '[\u0980-\u09FF]' then array['bengali'] else array['indian', 'loose'] end $$;
create or replace function coach_private.name_forms(k text, endings boolean) returns table(way text, form text, ends_a boolean, lvl int) language sql immutable set search_path = '' as $$
  -- Not for everyday words that sound like a name in English letters. Same as NOT_ACROSS.
  with script as (select coach_private.name_script(k) s where not endings or k <> all('{आणी,અને,आने,सबने,સૌને,நடனம்,लीए,लीये,ध्यान}'::text[])),
    ways as (select w from script x, unnest(case x.s when 'latin' then array['indian', 'loose', 'tamil', 'bengali', 'urdu', 'bare'] when 'urdu' then array['urdu', 'bare'] when 'indian' then coach_private.name_ways(k) end) w),
    stems as (select k stem, 3 lvl from script union all select v.stem, 2 from unnest(case when endings and k ~ '[\u0900-\u109F\u1780-\u17FF]' then coach_private.name_endings() || coach_private.name_tails() || string_to_array('ിന്റെ ന്റെ ിനെ നെ ിന് ിനോട് ും ின் வின் ிடம் ுடைய ும்', ' ') end) e,
      lateral (values (left(k, -char_length(e))), (case when left(k, -char_length(e)) ~ '\u0947$' then left(k, -char_length(e) - 1) || U&'\093E' end)) v(stem) where right(k, char_length(e)) = e and char_length(k) - char_length(e) >= 2 and v.stem is not null),
    plain as materialized (select ways.w, coach_private.name_rough(stems.stem, ways.w) f, coach_private.name_ends_a(stems.stem) a, stems.stem ~ '[ाাਾાாాಾാआআਆઆஆఆಆആ]$|[యಯയ]$' long_a, max(stems.lvl) lvl from ways, stems group by 1, 2, 3, 4)
  select w, f, a, max(lvl) from plain group by 1, 2, 3
  union all select 'table ' || w, f || case when char_length(f) <= 3 and long_a then 'A' else '' end || '$', null::boolean, max(lvl) from plain, script where script.s = 'indian' and char_length(f) >= 2 group by 1, 2
  union select 'table ' || y.w, y.f || case when char_length(y.f) <= 3 and y.long_a then 'A' else '' end || '$', null::boolean, 3 from (select u.w, coach_private.name_rough(e.o, u.w) f, e.o ~ '[ाাਾાாాಾാआআਆઆஆఆಆആ]$|[యಯയ]$' long_a
    from script, unnest(case when script.s = 'latin' then coach_private.name_english(k) end) e(o), unnest(coach_private.name_ways(e.o)) u(w)) y where char_length(y.f) >= 2
$$;
-- The classes of first sounds, for the children who could be meant at all: with those of the spellings in the table ("George" begins like जॉर्ज). It gets the first three letters of a word.
create or replace function coach_private.name_first(k text) returns text[] language sql immutable set search_path = '' as $$
  select array[translate(left(coach_private.name_rough(k, 'tamil'), 1), 'eiouyghdbjcv', 'aaaaakktpssp'), translate(left(coach_private.name_rough(k, 'bengali'), 1), 'eiouyghdbjcv', 'aaaaakktpssp')]
    || array_remove(string_to_array(split_part(split_part(coach_private.name_english_heads(), '|' || left(k, 3) || ' ', 2), '|', 1), ' '), '')
$$;
-- Same as looksLike() for one script.
create or replace function coach_private.name_looks(k text, a text, big boolean, p text, b text, is_first boolean, whole boolean) returns boolean language plpgsql immutable set search_path = '' as $$
declare indian boolean := p ~ '[\u0900-\u109F\u1780-\u17FF]'; n int := char_length(b); f int; vowel text := '[\u093E-\u094C\u09BE-\u09CC\u0A3E-\u0A4C\u0ABE-\u0ACC\u0B3E-\u0B4C\u0BBE-\u0BCC\u0C3E-\u0C4C\u0CBE-\u0CCC\u0D3E-\u0D4C]';
begin
  if indian <> (k ~ '[\u0900-\u109F\u1780-\u17FF]') then return false; end if;
  if whole then return k = p or (indian and coach_private.name_form(E'\x02' || k, p) = 2) or (a = b and n >= 3); end if;
  if indian then
    f := coach_private.name_form(k, p);
    if coach_private.name_ordinary(k) then return k <> p and f = 2; end if;
    if coach_private.name_spelt_alike(a, b) then return true; end if;
    return f = 2 or exists (select 1 from unnest(array[p, regexp_replace(p, '[्্੍્୍்్್്්]$', ''), regexp_replace(regexp_replace(regexp_replace(p, 'ം$', 'മ'), 'ం$', 'మ'), 'ಂ$', 'ಮ'),
        case when char_length(p) >= 4 then regexp_replace(p, '[ंਂં]$', '') else p end]) x where char_length(x) >= 2 and starts_with(k, x))
      or (char_length(p) >= 4 and strpos(k, regexp_replace(p, '्$', '')) > 0) or (char_length(coach_private.name_rough(p, 'bare')) >= 5 and coach_private.name_rough(p, 'bare') = coach_private.name_rough(k, 'bare')) or (n >= 3 and starts_with(a, left(b, -1)) and case when n >= 4 then right(b, 1) ~ vowel and substr(a, n, 1) ~ vowel else (right(b, 1) = 'ा' and substr(a, 3, 1) = 'े') or (char_length(p) = 3 and right(p, 1) ~ vowel and substr(k, 3, 1) ~ vowel and char_length(k) > 3 and coach_private.name_joined_on(substr(k, 4))) end) or (n >= 2 and starts_with(a, case when n >= 4 then regexp_replace(b, 'ं$', '') else b end));
  end if;
  if p ~ '[^\u0001-\u024F]' then return case when p ~ '[\u0E00-\u0EFF\u3040-\u30FF\u3400-\u9FFF]' then strpos(k, p) > 0 else starts_with(k, p) end; end if;
  if coach_private.name_spelt_alike(a, b) then return true; end if;
  if (char_length(p) >= 5 and strpos(k, p) > 0) or k = p || 's' then return true; end if;
  return (starts_with(k, p) and (big or char_length(p) >= case when is_first then 3 else 4 end)) or (n >= 4 and starts_with(a, b));
end $$;

-- What stands in a text for families, as in 202612251000, with the spelling as a third way to find the names to compare with, and in a note for one child (P266, P267). Same as namesIn().
-- No nested loops: from the sixth call of a connection on Postgres keeps one plan for every text, and with them 4,000 letters beside 400 children took 12 to 20 seconds instead of 3 to 4 (P266).
-- No JIT, always together with it: the loops that stay get a huge planned cost, so a real Postgres would compile the plan at every call, 10 seconds and more for a short message (P266, P280).
create or replace function coach_private.name_check(said text, others text[], owns text[] default '{}', out certain boolean, out ask text[]) returns record language plpgsql immutable set search_path = '' set enable_nestloop = off set jit = off as $$
declare
  sep text := '[' || coach_private.name_separators() || ']+'; indian text := '[\u0900-\u109F\u1780-\u17FF]'; t text; o text; w text; i int; j int; n int; mine text[] := '{}'; own_words text[]; clean text; small text[] := coach_private.small_words(); plain text[] := coach_private.plain_english(); days text[] := coach_private.name_weekdays();
  names text[]; keys text[]; gone boolean[]; parts text[]; part_p text[] := '{}'; part_gone boolean[] := '{}'; part_first boolean[] := '{}';
  shows text[]; word_keys text[]; bigs boolean[]; fits boolean[]; folded text[]; run_key text; run_show text; run_big boolean; c_show text[] := '{}'; c_key text[] := '{}'; c_big boolean[] := '{}'; c_whole boolean[] := '{}'; c_raw text[] := '{}'; raws text[]; run_raw text; raw_k text[] := '{}'; raw_v text[] := '{}'; everyday text[] := coach_private.everyday_english(); hump text;
begin
  certain := false; ask := '{}'; owns := coalesce(owns, '{}');
  if coalesce(btrim(said), '') = '' or coalesce(cardinality(others), 0) = 0 then return; end if;
  -- The words of the text as written, each with its key. A word that marks where one child ends and another begins has none.
  t := coach_private.name_readable(said); shows := array_remove(regexp_split_to_array(t, sep), ''); n := coalesce(cardinality(shows), 0);
  if n = 0 then return; end if;
  keys := string_to_array(coach_private.name_key(array_to_string(array(select case when x ~ indian or strpos(x, E'\x01') > 0 then '' else x end from unnest(shows) with ordinality u(x, y) order by y), E'\n')), E'\n');
  word_keys := array(select case when strpos(x, E'\x01') > 0 then '' when x ~ indian then coach_private.name_canon(lower(normalize(x, NFC))) else regexp_replace(coalesce(keys[y], ''), sep, '', 'g') end from unnest(shows) with ordinality u(x, y) order by y);
  others := coach_private.name_near(others, word_keys || array(select lower(y.part) from unnest(shows) x, unnest(coach_private.name_humps(x)) y(part))); if cardinality(others) = 0 then return; end if;
  -- What the wider rule does not hear is not certain either; that is most texts, and one reading of the names. A family with several children: whichever of them it is read for.
  if coach_private.names_beyond(said, others, owns) then
    if cardinality(owns) < 2 then certain := coach_private.names_at(said, others, owns[1], 2);
    else certain := exists (select 1 from unnest(others) c where not exists (select 1 from unnest(owns) x where not coach_private.names_at(said, array[c], x, 2))); end if;
  end if;
  if certain then return; end if;
  -- An Urdu name's parts as written: their keys fold letters into one.
  select coalesce(array_agg(coach_private.name_key(x.w)), '{}'), coalesce(array_agg(x.w), '{}') into raw_k, raw_v
    from (select distinct lower(normalize(z.w, NFC)) w from unnest(others || owns) nm, regexp_split_to_table(coach_private.name_tidy(nm), sep) z(w) where nm ~ '[\u0600-\u06FF]' and z.w ~ '[\u0600-\u06FF]') x;
  foreach o in array owns loop clean := coach_private.name_tidy(o); own_words := coach_private.name_words(clean); mine := mine || coach_private.name_parts(own_words, coach_private.name_shut(clean) || coach_private.name_joins(own_words)); end loop;
  -- The parts of every name, as names_at reads them.
  gone := array(select left(coalesce(x, ''), 1) = E'\x02' from unnest(others) with ordinality u(x, y) order by y);
  names := array(select regexp_replace(coach_private.name_tidy(coalesce(x, '')), '[\n\r]+', ' ', 'g') from unnest(others) with ordinality u(x, y) order by y);
  keys := string_to_array(coach_private.name_key(array_to_string(array(select case when x ~ '[^ -~]' then '' else x end from unnest(names) with ordinality u(x, y) order by y), E'\n')), E'\n');
  for i in 1 .. cardinality(names) loop
    parts := case when names[i] ~ '[^ -~]' then coach_private.name_words(names[i]) else array_remove(regexp_split_to_array(coalesce(keys[i], ''), sep), '') end;
    parts := coach_private.name_parts(parts, case when names[i] ~ '[-''\u2019]' then coach_private.name_shut(names[i]) else '{}' end || case when cardinality(parts) > 1 then coach_private.name_joins(parts) else '{}' end);
    part_p := part_p || parts; part_gone := part_gone || array_fill(gone[i], array[cardinality(parts)]); part_first := part_first || array(select x = parts[1] from unnest(parts) with ordinality u(x, y) order by y);
  end loop;
  raws := array(select case when shows[y] ~ '[؀-ۿ]' then lower(normalize(shows[y], NFC)) else x end from unnest(word_keys) with ordinality u(x, y) order by y);
  folded := string_to_array(coach_private.fold_text(array_to_string(shows, E'\n')), E'\n');
  bigs := array(select x ~ indian or coach_private.name_capital(coalesce(folded[y], '')) or coach_private.name_caseless(coalesce(folded[y], '')) from unnest(word_keys) with ordinality u(x, y) order by y);
  fits := array(select char_length(x) >= 2 and x !~ '^[0-9]+$' and x <> all(small) and x <> all(coach_private.name_endings()) from unnest(word_keys) with ordinality u(x, y) order by y);
  for i in 1 .. n loop
    w := word_keys[i]; continue when w = '';
    if char_length(w) >= 2 and w !~ '^[0-9]+$' and w <> all(small) and not (case when w ~ indian then exists (select 1 from unnest(days) d where starts_with(w, d)) else w = any(plain) or w = any(everyday) end) then
      c_show := c_show || shows[i]; c_key := c_key || w; c_big := c_big || bigs[i]; c_whole := c_whole || false; c_raw := c_raw || raws[i]; end if;
    if coach_private.name_script(w) = 'latin' and not exists (select 1 from unnest(mine) q where w = q or w = q || 's') then
      foreach hump in array coach_private.name_humps(shows[i]) loop
        hump := lower(hump); if char_length(hump) >= 2 and hump <> all(small) and hump <> all(plain) and hump <> all(everyday) then c_show := c_show || shows[i]; c_key := c_key || hump; c_big := c_big || true; c_whole := c_whole || false; c_raw := c_raw || hump; end if;
      end loop;
    end if;
    -- Side by side, two or three words that make one ("यश राज").
    run_key := w; run_show := shows[i]; run_big := bigs[i]; run_raw := raws[i];
    for j in i + 1 .. least(i + 2, n) loop
      exit when not fits[j] or not (case when j = i + 1 then fits[i] else run_key <> all(small) and run_key <> all(coach_private.name_endings()) and run_key !~ '^[0-9]+$' end);
      run_key := run_key || word_keys[j]; run_show := run_show || ' ' || shows[j]; run_big := run_big and bigs[j]; run_raw := run_raw || raws[j];
      if not (j = i + 1 and w = any(plain) and word_keys[j] = any(plain)) then c_show := c_show || run_show; c_key := c_key || run_key; c_big := c_big || run_big; c_whole := c_whole || true; c_raw := c_raw || run_raw; end if;
    end loop;
  end loop;
  ask := array(
    with part as materialized (select x.p, coach_private.name_sound(x.p) b, left(coach_private.name_spelt(coach_private.name_sound(x.p)), 2) b2, x.gone, x.is_first, x.own, coach_private.name_script(x.p) script from (select u.p, bool_and(u.g) gone, bool_or(u.f) is_first, bool_or(u.own) own
          from (select v.p, v.g, v.f, false own from unnest(part_p, part_gone, part_first) v(p, g, f) where v.p <> all(mine) and v.p <> all(small) union all select q, false, true, true from unnest(mine) q) u group by u.p) x),
      said_words as materialized (select u.s, u.k, u.big, u.whole, u.y, u.r, coach_private.name_sound(u.k) a, left(coach_private.name_spelt(coach_private.name_sound(u.k)), 2) a2, coach_private.name_script(u.k) script from unnest(c_show, c_key, c_big, c_whole, c_raw) with ordinality u(s, k, big, whole, r, y)
        where not exists (select 1 from unnest(mine) q where u.k = q or u.k = q || 's')),
      -- Two scripts: only when both are there.
      mixed as materialized (select exists (select 1 from said_words s, part p where s.script <> p.script and 'latin' in (s.script, p.script)) yes),
      part_forms as materialized (select p.p, p.script, f.* from part p, mixed, coach_private.name_forms(coalesce(raw_v[array_position(raw_k, p.p)], p.p), false) f where mixed.yes and char_length(f.form) >= 2),
      word_forms as materialized (select k.r, k.script, f.* from (select distinct s.r, s.script from said_words s) k, mixed, coach_private.name_forms(k.r, true) f where mixed.yes and f.form <> ''),
      across as materialized (
        select w.r, p.p, max(w.lvl) lvl, bool_or(false) starts, 0 n from word_forms w join part_forms p on p.way = w.way and p.form = w.form where w.script <> p.script and 'latin' in (w.script, p.script)
          and (char_length(p.form) >= 3 or coalesce(w.ends_a, p.ends_a, true) = coalesce(p.ends_a, w.ends_a, true)) group by w.r, p.p
        union all select w.r, p.p, 1, true, max(char_length(p.form)) from word_forms w join part_forms p on p.way = w.way and left(p.form, 3) = left(w.form, 3) where w.lvl = 3 and w.script <> p.script and 'latin' in (w.script, p.script) and char_length(p.form) >= 3 and starts_with(w.form, p.form) group by w.r, p.p),
      cross_level as materialized (select s.y, x.p, max(x.lvl) lvl from said_words s join across x on x.r = s.r where not x.starts or x.n >= case when s.script = 'latin' and not s.big then 4 else 3 end group by s.y, x.p),
      -- Cheap first: a word and a name that begin alike, one inside the other, or the same consonants.
      bare as materialized (select k, coach_private.name_rough(k, 'bare') c from (select s.k from said_words s where s.script in ('latin', 'indian') union select p.p from part p where p.script in ('latin', 'indian')) x),
      alike as materialized (
        select s.*, p.p, p.b, p.is_first, coach_private.name_rank(s.k, p.p) rnk from said_words s join part p on (left(s.k, 2) = left(p.p, 2) or left(s.a, 2) = left(p.b, 2) or s.a2 = p.b2 or strpos(s.k, regexp_replace(p.p, '्$', '')) > 0) where not p.own and s.script is not distinct from p.script and (not p.gone or s.big) and coach_private.name_looks(s.k, s.a, s.big, p.p, p.b, p.is_first, s.whole)
        union select s.*, p.p, p.b, p.is_first, coach_private.name_rank(s.k, p.p) from said_words s join bare sb on sb.k = s.k join bare pb on pb.c = sb.c join part p on p.p = pb.k where not s.whole and not p.own and (not p.gone or s.big) and char_length(sb.c) >= case when p.script = 'indian' then 5 else 4 end and s.script = p.script
        union select s.*, p.p, p.b, p.is_first, c.lvl from cross_level c join said_words s on s.y = c.y join part p on p.p = c.p where not p.own and (not p.gone or s.big)
          and case when s.whole then c.lvl = 3 and char_length(p.p) >= 5 else (p.is_first or char_length(p.p) >= 4 or (c.lvl = 3 and case when s.script = 'indian' then s.k ~ '[\u093E-\u094C\u09BE-\u09CC\u0A3E-\u0A4C\u0ABE-\u0ACC\u0B3E-\u0B4C\u0BBE-\u0BCC\u0C3E-\u0C4C\u0CBE-\u0CCC\u0D3E-\u0D4C]' else s.big end)) and (c.lvl >= 2 or not coach_private.name_ordinary(s.k)) end),
      found as (select distinct on (lower(normalize(l.s, NFC))) l.s, l.y from alike l
        -- The child's own name, in either script, with letters behind it, is theirs, unless it can as well be the other child's.
        where not exists (select 1 from part q where q.own and case when q.script is distinct from l.script then coalesce((select c.lvl from cross_level c where c.y = l.y and c.p = q.p), 0) > l.rnk
                -- Not when it is as well the other child's in a third script, or that longer name with letters behind it (P266).
                and not (l.rnk = 0 and coach_private.name_spelt_alike(l.a, l.b)) and not (starts_with(l.a, l.b) and ((l.rnk = 0 and l.a = l.b) or ((select c.lvl from cross_level c where c.y = l.y and c.p = q.p) < 3 and (l.rnk = 0 or (l.p !~ '[\u0900-\u097F]' and coach_private.name_consonants(coalesce(raw_v[array_position(raw_k, l.p)], l.p)) > coach_private.name_consonants(q.p))))))
            -- And the other name does not explain more of the word ("Ishan" in a note for Isha, beside an Eeshan).
            when starts_with(l.k, q.p) and char_length(q.p) >= 3 and coach_private.name_consonants(coalesce(raw_v[array_position(raw_k, l.p)], l.p)) <= coach_private.name_consonants(q.p)
              and case when coach_private.name_script(l.p) is distinct from q.script then l.rnk < 2 else l.rnk = 0 and not (starts_with(l.a, l.b) and char_length(l.b) > char_length(q.b)) end then true
            when q.script = 'indian' then coach_private.name_script(l.p) = 'indian' and coach_private.name_form(l.k, q.p) = 2 and coach_private.name_form(l.k, l.p) < 2 and substr(l.k, char_length(q.p) + 1, 1) <> 'ं'
              and (l.p ~ '[ऀ-ॿ]' or char_length(l.p) <= char_length(q.p) or not starts_with(l.a, l.b))
            else char_length(q.p) > char_length(l.p) and starts_with(l.k, q.p) and starts_with(q.p, l.p) end)
        order by lower(normalize(l.s, NFC)), l.y)
    select f.s from found f order by f.y);
end $$;

revoke all on function coach_private.name_check(text, text[], text[]), coach_private.name_english_list(), coach_private.name_english_heads(), coach_private.name_english(text), coach_private.name_ways(text), coach_private.name_first(text), coach_private.name_spelt(text), coach_private.name_spelt_alike(text, text), coach_private.name_sound(text), coach_private.name_rough(text, text), coach_private.name_forms(text, boolean), coach_private.name_looks(text, text, boolean, text, text, boolean, boolean) from public, anon, authenticated;
notify pgrst, 'reload schema';
