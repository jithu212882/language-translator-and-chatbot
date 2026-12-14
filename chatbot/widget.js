(() => {
  "use strict";

  const _scriptSrc = document.currentScript && document.currentScript.src;
  const _isLocal =
    window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
  const CHAT_ENDPOINT =
    window.SPAIT_CHAT_URL ||
    (_isLocal
      ? "http://127.0.0.1:3001/chat"
      : _scriptSrc
        ? new URL("/chat", _scriptSrc).toString()
        : "/chat");

  const I18N = {
    en: {
      chat: "Talk with Spait AI",
      close: "Close",
      send: "Send",
      placeholder: "Type your message...",
      greeting: "Hello. I am Spait AI. How can I help you today?",
      privacy: "If you share your details, our team may contact you.",
      typing: "...",
      error: "I would love to help you personally. Please leave your details and our team will contact you, or call +1 (321) 355-5788.",
      quick: [
        "What services do you offer?",
        "I want to build software or an app",
        "How do I apply for a job?",
        "Talk to our team",
      ],
      formTitle: "Connect with our team",
      name: "Name",
      email: "Email",
      phone: "Phone",
      company: "Company",
      message: "Message",
      consent: "I agree to be contacted by Spait Infotech.",
      submit: "Submit",
      cancel: "Cancel",
      formErr: "Please check your details.",
    },
    es: {
      chat: "Habla con Spait AI",
      close: "Cerrar",
      send: "Enviar",
      placeholder: "Escribe tu mensaje...",
      greeting: "Hola. Soy Spait AI. Como puedo ayudarte hoy?",
      privacy: "Si compartes tus datos, nuestro equipo puede contactarte.",
      typing: "...",
      error: "Me encantaría ayudarte personalmente. Déjanos tus datos y nuestro equipo te contactará, o llama al +1 (321) 355-5788.",
      quick: [
        "Que servicios ofrecen?",
        "Quiero crear un software o una app",
        "Como puedo postularme a un empleo?",
        "Hablar con nuestro equipo",
      ],
      formTitle: "Conectar con nuestro equipo",
      name: "Nombre",
      email: "Correo",
      phone: "Telefono",
      company: "Empresa",
      message: "Mensaje",
      consent: "Acepto ser contactado por Spait Infotech.",
      submit: "Enviar",
      cancel: "Cancelar",
      formErr: "Por favor revisa tus datos.",
    },
    de: {
      chat: "Sprechen Sie mit Spait AI",
      close: "Schliessen",
      send: "Senden",
      placeholder: "Nachricht eingeben...",
      greeting: "Hallo. Ich bin Spait AI. Wie kann ich Ihnen heute helfen?",
      privacy: "Wenn Sie Ihre Daten teilen, kann unser Team Sie kontaktieren.",
      typing: "...",
      error: "Ich helfe Ihnen gerne persönlich weiter. Bitte hinterlassen Sie Ihre Daten, und unser Team meldet sich bei Ihnen, oder rufen Sie +1 (321) 355-5788 an.",
      quick: [
        "Welche Dienstleistungen bieten Sie an?",
        "Ich mochte eine Software oder App entwickeln",
        "Wie bewerbe ich mich auf eine Stelle?",
        "Mit unserem Team sprechen",
      ],
      formTitle: "Mit unserem Team verbinden",
      name: "Name",
      email: "E-Mail",
      phone: "Telefon",
      company: "Firma",
      message: "Nachricht",
      consent: "Ich stimme zu, von Spait Infotech kontaktiert zu werden.",
      submit: "Absenden",
      cancel: "Abbrechen",
      formErr: "Bitte pruefen Sie Ihre Angaben.",
    },
    ar: {
      chat: "تحدث مع Spait AI",
      close: "إغلاق",
      send: "إرسال",
      placeholder: "اكتب رسالتك...",
      greeting: "مرحبا. أنا Spait AI. كيف يمكنني مساعدتك اليوم؟",
      privacy: "إذا شاركت بياناتك، فقد يتواصل معك فريقنا.",
      typing: "...",
      error: "يسعدني مساعدتك شخصياً. يرجى ترك بياناتك وسيتواصل معك فريقنا، أو اتصل على +1 (321) 355-5788.",
      quick: [
        "ما هي الخدمات التي تقدمونها؟",
        "أريد بناء برنامج أو تطبيق",
        "كيف أتقدم لوظيفة؟",
        "التحدث مع فريقنا",
      ],
      formTitle: "تواصل مع فريقنا",
      name: "الاسم",
      email: "البريد الإلكتروني",
      phone: "الهاتف",
      company: "الشركة",
      message: "الرسالة",
      consent: "أوافق على أن تتواصل معي شركة Spait Infotech.",
      submit: "إرسال",
      cancel: "إلغاء",
      formErr: "يرجى التحقق من بياناتك.",
    },
    ja: {
      chat: "Spait AI と話す",
      close: "閉じる",
      send: "送信",
      placeholder: "メッセージを入力...",
      greeting: "こんにちは。Spait AI です。本日はどのようなご用件でしょうか？",
      privacy: "詳細を共有いただくと、担当者よりご連絡する場合があります。",
      typing: "...",
      error: "直接お手伝いいたします。ご連絡先をご入力いただければ担当者よりご連絡いたします。お急ぎの場合は +1 (321) 355-5788 までお電話ください。",
      quick: [
        "どのようなサービスを提供していますか？",
        "ソフトウェアやアプリを開発したい",
        "求人への応募方法は？",
        "チームに相談する",
      ],
      formTitle: "チームに連絡する",
      name: "お名前",
      email: "メール",
      phone: "電話番号",
      company: "会社名",
      message: "メッセージ",
      consent: "Spait Infotech からの連絡に同意します。",
      submit: "送信",
      cancel: "キャンセル",
      formErr: "入力内容をご確認ください。",
    },
    ko: {
      chat: "Spait AI와 대화하기",
      close: "닫기",
      send: "전송",
      placeholder: "메시지를 입력하세요...",
      greeting: "안녕하세요. Spait AI입니다. 오늘 어떻게 도와드릴까요?",
      privacy: "정보를 공유해 주시면 담당 팀이 연락드릴 수 있습니다.",
      typing: "...",
      error: "직접 도와드리겠습니다. 연락처를 남겨주시면 저희 팀이 연락드리겠습니다. 또는 +1 (321) 355-5788로 전화해 주세요.",
      quick: [
        "어떤 서비스를 제공하나요?",
        "소프트웨어나 앱을 만들고 싶습니다",
        "채용에 어떻게 지원하나요?",
        "팀과 상담하기",
      ],
      formTitle: "팀에 문의하기",
      name: "이름",
      email: "이메일",
      phone: "전화번호",
      company: "회사명",
      message: "메시지",
      consent: "Spait Infotech의 연락에 동의합니다.",
      submit: "제출",
      cancel: "취소",
      formErr: "입력 정보를 확인해 주세요.",
    },
    fr: {
      chat: "Parlez avec Spait AI",
      close: "Fermer",
      send: "Envoyer",
      placeholder: "Ecrivez votre message...",
      greeting: "Bonjour. Je suis Spait AI. Comment puis-je vous aider aujourd'hui ?",
      privacy: "Si vous partagez vos coordonnees, notre equipe pourra vous contacter.",
      typing: "...",
      error: "Je serais ravi de vous aider personnellement. Veuillez laisser vos coordonnées et notre équipe vous contactera, ou appelez le +1 (321) 355-5788.",
      quick: [
        "Quels services offrez-vous ?",
        "Je veux creer un logiciel ou une application",
        "Comment postuler a un emploi ?",
        "Parler a notre equipe",
      ],
      formTitle: "Contacter notre equipe",
      name: "Nom",
      email: "Courriel",
      phone: "Telephone",
      company: "Entreprise",
      message: "Message",
      consent: "J'accepte d'etre contacte par Spait Infotech.",
      submit: "Envoyer",
      cancel: "Annuler",
      formErr: "Veuillez verifier vos informations.",
    },
    hi: {
      chat: "Spait AI से बात करें",
      close: "बंद करें",
      send: "भेजें",
      placeholder: "अपना संदेश लिखें...",
      greeting: "नमस्ते। मैं Spait AI हूँ। आज मैं आपकी क्या मदद कर सकता हूँ?",
      privacy: "यदि आप अपना विवरण साझा करते हैं, तो हमारी टीम आपसे संपर्क कर सकती है।",
      typing: "...",
      error: "मैं व्यक्तिगत रूप से आपकी मदद करना चाहूँगा। कृपया अपना विवरण दें और हमारी टीम आपसे संपर्क करेगी, या +1 (321) 355-5788 पर कॉल करें।",
      quick: [
        "आप कौन सी सेवाएं प्रदान करते हैं?",
        "मैं एक सॉफ्टवेयर या ऐप बनवाना चाहता हूँ",
        "मैं नौकरी के लिए आवेदन कैसे करूँ?",
        "हमारी टीम से बात करें",
      ],
      formTitle: "हमारी टीम से जुड़ें",
      name: "नाम",
      email: "ईमेल",
      phone: "फ़ोन",
      company: "कंपनी",
      message: "संदेश",
      consent: "मैं Spait Infotech द्वारा संपर्क किए जाने के लिए सहमत हूँ।",
      submit: "सबमिट करें",
      cancel: "रद्द करें",
      formErr: "कृपया अपना विवरण जांचें।",
    },
    ta: {
      chat: "Spait AI உடன் பேசுங்கள்",
      close: "மூடு",
      send: "அனுப்பு",
      placeholder: "உங்கள் செய்தியை எழுதுங்கள்...",
      greeting: "வணக்கம். நான் Spait AI. இன்று உங்களுக்கு எவ்வாறு உதவ முடியும்?",
      privacy: "உங்கள் விவரங்களைப் பகிர்ந்தால், எங்கள் குழு உங்களைத் தொடர்பு கொள்ளலாம்.",
      typing: "...",
      error: "நான் நேரடியாக உங்களுக்கு உதவ விரும்புகிறேன். உங்கள் விவரங்களை உள்ளிடவும், எங்கள் குழு உங்களைத் தொடர்பு கொள்ளும், அல்லது +1 (321) 355-5788 என்ற எண்ணில் அழைக்கவும்.",
      quick: [
        "நீங்கள் என்ன சேவைகள் வழங்குகிறீர்கள்?",
        "நான் ஒரு மென்பொருள் அல்லது செயலி உருவாக்க விரும்புகிறேன்",
        "வேலைக்கு நான் எவ்வாறு விண்ணப்பிப்பது?",
        "எங்கள் குழுவுடன் பேசுங்கள்",
      ],
      formTitle: "எங்கள் குழுவுடன் இணையுங்கள்",
      name: "பெயர்",
      email: "மின்னஞ்சல்",
      phone: "தொலைபேசி",
      company: "நிறுவனம்",
      message: "செய்தி",
      consent: "Spait Infotech என்னைத் தொடர்பு கொள்ள நான் சம்மதிக்கிறேன்.",
      submit: "சமர்ப்பிக்கவும்",
      cancel: "ரத்து செய்",
      formErr: "உங்கள் விவரங்களைச் சரிபார்க்கவும்.",
    },
    zh: {
      chat: "与 Spait AI 对话",
      close: "关闭",
      send: "发送",
      placeholder: "请输入您的消息...",
      greeting: "您好！我是 Spait AI。今天有什么可以帮您？",
      privacy: "分享您的信息即表示同意我们的团队与您联系。",
      typing: "...",
      error: "我很乐意亲自为您提供帮助。请留下您的联系方式，我们的团队将与您联系，或致电 +1 (321) 355-5788。",
      quick: [
        "你们提供哪些服务？",
        "我想开发软件或应用程序",
        "如何申请职位？",
        "联系我们的团队",
      ],
      formTitle: "联系我们的团队",
      name: "姓名",
      email: "电子邮箱",
      phone: "电话",
      company: "公司",
      message: "留言",
      consent: "我同意 Spait Infotech 与我联系。",
      submit: "提交",
      cancel: "取消",
      formErr: "请检查您的信息。",
    },
    "pt-BR": {
      chat: "Falar com a Spait AI", close: "Fechar", send: "Enviar", placeholder: "Digite sua mensagem...",
      greeting: "Olá. Sou a Spait AI. Como posso ajudar hoje?", privacy: "Ao compartilhar seus dados, nossa equipe poderá entrar em contato.",
      typing: "...", error: "Adoraria ajudar pessoalmente. Deixe seus dados para contato ou ligue para +1 (321) 355-5788.",
      quick: ["Quais serviços vocês oferecem?", "Quero desenvolver um software ou app", "Como me candidatar a uma vaga?", "Falar com a equipe"],
      formTitle: "Fale com nossa equipe", name: "Nome", email: "E-mail", phone: "Telefone", company: "Empresa", message: "Mensagem",
      consent: "Concordo que a Spait Infotech entre em contato.", submit: "Enviar", cancel: "Cancelar", formErr: "Verifique seus dados."
    },
    ga: {
      chat: "Labhair le Spait AI", close: "Dún", send: "Seol", placeholder: "Clóscríobh do theachtaireacht...",
      greeting: "Dia duit. Is mise Spait AI. Conas is féidir liom cabhrú leat inniu?", privacy: "Má roinneann tú do shonraí, féadfaidh ár bhfoireann teagmháil a dhéanamh leat.",
      typing: "...", error: "Ba bhreá liom cabhrú go pearsanta. Fág do shonraí nó glaoigh ar +1 (321) 355-5788.",
      quick: ["Cad iad na seirbhísí a chuireann sibh ar fáil?", "Ba mhaith liom bogearraí nó aip a thógáil", "Conas a dhéanaim iarratas ar phost?", "Labhair lenár bhfoireann"],
      formTitle: "Déan teagmháil lenár bhfoireann", name: "Ainm", email: "Ríomhphost", phone: "Fón", company: "Cuideachta", message: "Teachtaireacht",
      consent: "Aontaím go ndéanfaidh Spait Infotech teagmháil liom.", submit: "Seol", cancel: "Cealaigh", formErr: "Seiceáil do shonraí."
    },
    ru: {
      chat: "Чат с Spait AI", close: "Закрыть", send: "Отправить", placeholder: "Введите сообщение...",
      greeting: "Здравствуйте! Я Spait AI. Чем я могу вам помочь?", privacy: "Отправляя данные, вы соглашаетесь на связь с нашей командой.",
      typing: "...", error: "Я с радостью помогу лично. Оставьте контакты или позвоните +1 (321) 355-5788.",
      quick: ["Какие услуги вы предлагаете?", "Я хочу разработать ПО или приложение", "Как откликнуться на вакансию?", "Связаться с командой"],
      formTitle: "Связаться с командой", name: "Имя", email: "Email", phone: "Телефон", company: "Компания", message: "Сообщение",
      consent: "Я согласен на связь со стороны Spait Infotech.", submit: "Отправить", cancel: "Отмена", formErr: "Проверьте ваши данные."
    },
    it: {
      chat: "Parla con Spait AI", close: "Chiudi", send: "Invia", placeholder: "Scrivi il tuo messaggio...",
      greeting: "Ciao. Sono Spait AI. Come posso aiutarti oggi?", privacy: "Condividendo i tuoi dati, il nostro team potrà contattarti.",
      typing: "...", error: "Sarei felice di aiutarti personalmente. Lascia i tuoi dati o chiama +1 (321) 355-5788.",
      quick: ["Quali servizi offrite?", "Vorrei sviluppare un software o un'app", "Come posso candidarmi?", "Parla con il nostro team"],
      formTitle: "Contatta il nostro team", name: "Nome", email: "Email", phone: "Telefono", company: "Azienda", message: "Messaggio",
      consent: "Acconsento ad essere contattato da Spait Infotech.", submit: "Invia", cancel: "Annulla", formErr: "Controlla i tuoi dati."
    },
    nl: {
      chat: "Praat met Spait AI", close: "Sluiten", send: "Verzenden", placeholder: "Typ uw bericht...",
      greeting: "Hallo. Ik ben Spait AI. Hoe kan ik u vandaag helpen?", privacy: "Als u uw gegevens deelt, kan ons team contact met u opnemen.",
      typing: "...", error: "Ik help u graag persoonlijk. Laat uw gegevens achter of bel +1 (321) 355-5788.",
      quick: ["Welke diensten bieden jullie aan?", "Ik wil software of een app bouwen", "Hoe solliciteer ik?", "Praat met ons team"],
      formTitle: "Neem contact op", name: "Naam", email: "E-mail", phone: "Telefoon", company: "Bedrijf", message: "Bericht",
      consent: "Ik ga ermee akkoord dat Spait Infotech contact met mij opneemt.", submit: "Verzenden", cancel: "Annuleren", formErr: "Controleer uw gegevens."
    },
    pl: {
      chat: "Porozmawiaj z Spait AI", close: "Zamknij", send: "Wyślij", placeholder: "Wpisz wiadomość...",
      greeting: "Cześć. Jestem Spait AI. Jak mogę pomóc?", privacy: "Udostępniając dane, zgadzasz się na kontakt naszego zespołu.",
      typing: "...", error: "Chętnie pomogę osobiście. Zostaw dane lub zadzwoń +1 (321) 355-5788.",
      quick: ["Jakie usługi oferujecie?", "Chcę stworzyć oprogramowanie lub aplikację", "Jak aplikować do pracy?", "Porozmawiaj z zespołem"],
      formTitle: "Skontaktuj się z zespołem", name: "Imię", email: "E-mail", phone: "Telefon", company: "Firma", message: "Wiadomość",
      consent: "Zgadzam się na kontakt ze strony Spait Infotech.", submit: "Wyślij", cancel: "Annulluj", formErr: "Sprawdź swoje dane."
    },
    uk: {
      chat: "Чат із Spait AI", close: "Закрити", send: "Надіслати", placeholder: "Введіть повідомлення...",
      greeting: "Вітаю! Я Spait AI. Чим можу допомогти?", privacy: "Надаючи дані, ви погоджуєтесь на зв'язок з нашою командою.",
      typing: "...", error: "Радо допоможу особисто. Залиште контакти або зателефонуйте +1 (321) 355-5788.",
      quick: ["Які послуги ви надаєте?", "Я хочу створити ПЗ або додаток", "Як податися на вакансію?", "Зв'язатися з командою"],
      formTitle: "Зв'язатися з командою", name: "Ім'я", email: "Email", phone: "Телефон", company: "Компанія", message: "Повідомлення",
      consent: "Я погоджуюсь на зв'язок від Spait Infotech.", submit: "Надіслати", cancel: "Скасувати", formErr: "Перевірте ваші дані."
    },
    sv: {
      chat: "Prata med Spait AI", close: "Stäng", send: "Skicka", placeholder: "Skriv ditt meddelande...",
      greeting: "Hej. Jag är Spait AI. Hur kan jag hjälpa dig idag?", privacy: "Om du delar dina uppgifter kan vårt team kontakta dig.",
      typing: "...", error: "Jag hjälper dig gärna personligen. Lämna dina uppgifter eller ring +1 (321) 355-5788.",
      quick: ["Vilka tjänster erbjuder ni?", "Jag vill bygga programvara eller en app", "Hur söker jag jobb?", "Prata med vårt team"],
      formTitle: "Kontakta vårt team", name: "Namn", email: "E-post", phone: "Telefon", company: "Företag", message: "Meddelande",
      consent: "Jag godkänner att Spait Infotech kontaktar mig.", submit: "Skicka", cancel: "Avbryt", formErr: "Kontrollera dina uppgifter."
    },
    el: {
      chat: "Μιλήστε με το Spait AI", close: "Κλείσιμο", send: "Αποστολή", placeholder: "Γράψτε το μήνυμά σας...",
      greeting: "Γεια σας. Είμαι το Spait AI. Πώς μπορώ να σας βοηθήσω;", privacy: "Κοινοποιώντας τα στοιχεία σας, η ομάδα μας μπορεί να επικοινωνήσει μαζί σας.",
      typing: "...", error: "Θα χαρώ να σας βοηθήσω προσωπικά. Αφήστε τα στοιχεία σας ή καλέστε +1 (321) 355-5788.",
      quick: ["Τι υπηρεσίες προσφέρετε;", "Θέλω να φτιάξω λογισμικό ή εφαρμογή", "Πώς κάνω αίτηση για εργασία;", "Μιλήστε με την ομάδα μας"],
      formTitle: "Επικοινωνήστε με την ομάδα μας", name: "Όνομα", email: "Email", phone: "Τηλέφωνο", company: "Εταιρεία", message: "Μήνυμα",
      consent: "Συμφωνώ να επικοινωνήσει μαζί μου η Spait Infotech.", submit: "Υποβολή", cancel: "Ακύρωση", formErr: "Ελέγξτε τα στοιχεία σας."
    },
    af: {
      chat: "Praat met Spait AI", close: "Sluit", send: "Stuur", placeholder: "Tik jou boodskap...",
      greeting: "Hallo. Ek is Spait AI. Hoe kan ek jou vandag help?", privacy: "As jy jou besonderhede deel, kan ons span jou kontak.",
      typing: "...", error: "Ek help graag persoonlik. Los jou besonderhede of skakel +1 (321) 355-5788.",
      quick: ["Watter dienste bied julle aan?", "Ek wil sagteware of 'n app bou", "Hoe doen ek aansoek vir 'n werk?", "Praat met ons span"],
      formTitle: "Kontak ons span", name: "Naam", email: "E-pos", phone: "Foon", company: "Maatskappy", message: "Boodskap",
      consent: "Ek stem in dat Spait Infotech my kontak.", submit: "Stuur", cancel: "Kanselleer", formErr: "Gaan jou besonderhede na."
    },
    zu: {
      chat: "Xoxa ne-Spait AI", close: "Vala", send: "Thumela", placeholder: "Bhala umlayezo wakho...",
      greeting: "Sawubona. Ngingu-Spait AI. Ngingakusiza ngani namuhla?", privacy: "Uma wabelana ngemininingwane yakho, ithimba lethu lingaxhumana nawe.",
      typing: "...", error: "Ngingathanda ukukusiza. Shiya imininingwane yakho noma ushayele +1 (321) 355-5788.",
      quick: ["Yiziphi izinsizakalo enizinikezayo?", "Ngifuna ukwakha isofthiwe noma i-app", "Ngifaka kanjani isicelo somsebenzi?", "Xoxa nethimba lethu"],
      formTitle: "Xhumana nethimba lethu", name: "Igama", email: "I-imeyili", phone: "Ucingo", company: "Inkampani", message: "Umlayezo",
      consent: "Ngiyavuma ukuthi i-Spait Infotech ingithinte.", submit: "Thumela", cancel: "Khansela", formErr: "Hlola imininingwane yakho."
    },
    xh: {
      chat: "Thetha ne-Spait AI", close: "Vala", send: "Thumela", placeholder: "Chwetheza umyalezo wakho...",
      greeting: "Molo. Ndingu-Spait AI. Ndingakunceda njani namhlanje?", privacy: "Ukuba wabelana ngeenkcukacha zakho, iqela lethu linokuqhagamshelana nawe.",
      typing: "...", error: "Ndingathanda ukukunceda. Shiya iinkcukacha zakho okanye tsalela +1 (321) 355-5788.",
      quick: ["Ziziphi iinkonzo enizinikezelayo?", "Ndifuna ukwakha isoftwe okanye i-app", "Ndifaka njani isicelo somsebenzi?", "Thetha neqela lethu"],
      formTitle: "Qhagamshelana neqela lethu", name: "Igama", email: "I-imeyile", phone: "Ifowuni", company: "Inkampani", message: "Umyalezo",
      consent: "Ndiyavuma ukuba i-Spait Infotech iqhagamshelane nam.", submit: "Thumela", cancel: "Rhoxisa", formErr: "Jonga iinkcukacha zakho."
    },
    tr: {
      chat: "Spait AI ile konuş", close: "Kapat", send: "Gönder", placeholder: "Mesajınızı yazın...",
      greeting: "Merhaba. Ben Spait AI. Bugün size nasıl yardımcı olabilirim?", privacy: "Bilgilerinizi paylaşırsanız ekibimiz sizinle iletişime geçebilir.",
      typing: "...", error: "Size kişisel olarak yardımcı olmak isterim. Bilgilerinizi bırakın veya +1 (321) 355-5788'i arayın.",
      quick: ["Hangi hizmetleri sunuyorsunuz?", "Yazılım veya uygulama geliştirmek istiyorum", "Nasıl iş başvurusu yapabilirim?", "Ekibimizle konuşun"],
      formTitle: "Ekibimizle iletişime geçin", name: "Ad", email: "E-posta", phone: "Telefon", company: "Şirket", message: "Mesaj",
      consent: "Spait Infotech'in benimle iletişime geçmesini kabul ediyorum.", submit: "Gönder", cancel: "İptal", formErr: "Bilgilerinizi kontrol edin."
    },
    fa: {
      chat: "گفتگو با Spait AI", close: "بستن", send: "ارسال", placeholder: "پیام خود را بنویسید...",
      greeting: "سلام. من Spait AI هستم. چطور می‌توانم کمکتان کنم؟", privacy: "با اشتراک‌گذاری اطلاعات، تیم ما می‌تواند با شما تماس بگیرد.",
      typing: "...", error: "خوشحال می‌شوم شخصاً کمک کنم. اطلاعات خود را ثبت کنید یا با +1 (321) 355-5788 تماس بگیرید.",
      quick: ["چه خدماتی ارائه می‌دهید؟", "می‌خواهم نرم‌افزار یا اپلیکیشن بسازم", "چگونه برای شغل درخواست بدهم؟", "صحبت با تیم ما"],
      formTitle: "ارتباط با تیم ما", name: "نام", email: "ایمیل", phone: "تلفن", company: "شرکت", message: "پیام",
      consent: "موافقم Spait Infotech با من تماس بگیرد.", submit: "ارسال", cancel: "لغو", formErr: "اطلاعات خود را بررسی کنید."
    },
    he: {
      chat: "שיחה עם Spait AI", close: "סגור", send: "שלח", placeholder: "הקלד הודעה...",
      greeting: "שלום. אני Spait AI. איך אוכל לעזור היום?", privacy: "בשיתוף הפרטים שלך, הצוות שלנו יוכל ליצור איתך קשר.",
      typing: "...", error: "אשמח לעזור אישית. השאר פרטים או התקשר ל-+1 (321) 355-5788.",
      quick: ["אילו שירותים אתם מציעים?", "אני רוצה לפתח תוכנה או אפליקציה", "איך מגישים מועמדות לעבודה?", "דבר עם הצוות שלנו"],
      formTitle: "צור קשר עם הצוות", name: "שם", email: "אימייל", phone: "טלפון", company: "חברה", message: "הודעה",
      consent: "אני מאשר ל-Spait Infotech ליצור איתי קשר.", submit: "שלח", cancel: "ביטול", formErr: "בדוק את הפרטים שלך."
    },
    ms: {
      chat: "Bual dengan Spait AI", close: "Tutup", send: "Hantar", placeholder: "Taip mesej anda...",
      greeting: "Hai. Saya Spait AI. Bagaimana saya boleh bantu anda hari ini?", privacy: "Jika anda berkongsi maklumat anda, pasukan kami boleh menghubungi anda.",
      typing: "...", error: "Saya sedia membantu secara peribadi. Tinggalkan maklumat anda atau hubungi +1 (321) 355-5788.",
      quick: ["Apakah perkhidmatan yang ditawarkan?", "Saya mahu bina perisian atau aplikasi", "Bagaimana cara memohon kerja?", "Bercakap dengan pasukan kami"],
      formTitle: "Hubungi pasukan kami", name: "Nama", email: "E-mel", phone: "Telefon", company: "Syarikat", message: "Mesej",
      consent: "Saya bersetuju Spait Infotech menghubungi saya.", submit: "Hantar", cancel: "Batal", formErr: "Sila semak maklumat anda."
    },
    vi: {
      chat: "Trò chuyện với Spait AI", close: "Đóng", send: "Gửi", placeholder: "Nhập tin nhắn của bạn...",
      greeting: "Xin chào. Tôi là Spait AI. Tôi có thể giúp gì cho bạn hôm nay?", privacy: "Nếu bạn chia sẻ thông tin, đội ngũ của chúng tôi có thể liên hệ lại.",
      typing: "...", error: "Tôi rất sẵn lòng hỗ trợ trực tiếp. Hãy để lại thông tin hoặc gọi +1 (321) 355-5788.",
      quick: ["Bạn cung cấp những dịch vụ gì?", "Tôi muốn xây dựng phần mềm hoặc ứng dụng", "Làm thế nào để ứng tuyển?", "Trao đổi với đội ngũ"],
      formTitle: "Kết nối với đội ngũ", name: "Họ tên", email: "Email", phone: "Điện thoại", company: "Công ty", message: "Tin nhắn",
      consent: "Tôi đồng ý để Spait Infotech liên hệ với tôi.", submit: "Gửi", cancel: "Hủy", formErr: "Vui lòng kiểm tra lại thông tin."
    },
    ur: {
      chat: "Spait AI سے بات کریں", close: "بند کریں", send: "بھیجیں", placeholder: "اپنا پیغام لکھیں...",
      greeting: "ہیلو۔ میں Spait AI ہوں۔ آج میں آپ کی کیا مدد کر سکتا ہوں؟", privacy: "اپنی تفصیلات شیئر کرنے پر ہماری ٹیم آپ سے رابطہ کر سکتی ہے۔",
      typing: "...", error: "میں ذاتی طور پر مدد کرنا چاہوں گا۔ اپنی تفصیلات درج کریں یا +1 (321) 355-5788 پر کال کریں۔",
      quick: ["آپ کون سی خدمات فراہم کرتے ہیں؟", "میں سافٹ ویئر یا ایپ بنوانا چاہتا ہوں", "نوکری کے لیے درخواست کیسے دیں؟", "ہماری ٹیم سے بات کریں"],
      formTitle: "ہماری ٹیم سے رابطہ کریں", name: "نام", email: "ای میل", phone: "فون", company: "کمپنی", message: "پیغام",
      consent: "میں Spait Infotech کو رابطہ کرنے کی اجازت دیتا ہوں۔", submit: "جمع کرائیں", cancel: "منسوخ کریں", formErr: "براہ کرم اپنی تفصیلات چیک کریں۔"
    },
    id: {
      chat: "Bicara dengan Spait AI", close: "Tutup", send: "Kirim", placeholder: "Ketik pesan Anda...",
      greeting: "Halo. Saya Spait AI. Ada yang bisa saya bantu hari ini?", privacy: "Jika Anda membagikan detail, tim kami dapat menghubungi Anda.",
      typing: "...", error: "Saya senang membantu secara langsung. Tinggalkan detail Anda atau hubungi +1 (321) 355-5788.",
      quick: ["Layanan apa saja yang ditawarkan?", "Saya ingin membuat software atau aplikasi", "Bagaimana cara melamar kerja?", "Bicara dengan tim kami"],
      formTitle: "Hubungi tim kami", name: "Nama", email: "Email", phone: "Telepon", company: "Perusahaan", message: "Pesan",
      consent: "Saya setuju Spait Infotech menghubungi saya.", submit: "Kirim", cancel: "Batal", formErr: "Periksa kembali data Anda."
    },
    th: {
      chat: "คุยกับ Spait AI", close: "ปิด", send: "ส่ง", placeholder: "พิมพ์ข้อความของคุณ...",
      greeting: "สวัสดี ฉันคือ Spait AI วันนี้มีอะไรให้ฉันช่วยไหม", privacy: "หากคุณแชร์ข้อมูล ทีมงานของเราอาจติดต่อกลับหาคุณ",
      typing: "...", error: "ฉันยินดีช่วยเหลือเป็นการส่วนตัว กรุณาทิ้งข้อมูลไว้หรือโทร +1 (321) 355-5788",
      quick: ["คุณให้บริการอะไรบ้าง", "ฉันต้องการสร้างซอฟต์แวร์หรือแอป", "สมัครงานอย่างไร", "คุยกับทีมงานของเรา"],
      formTitle: "ติดต่อทีมงานของเรา", name: "ชื่อ", email: "อีเมล", phone: "โทรศัพท์", company: "บริษัท", message: "ข้อความ",
      consent: "ฉันยินยอมให้ Spait Infotech ติดต่อกลับ", submit: "ส่ง", cancel: "ยกเลิก", formErr: "กรุณาตรวจสอบข้อมูลของคุณ"
    },
  };

  function getLang() {
    return (
      localStorage.getItem("lang_module_selected") ||
      document.documentElement.lang ||
      "en"
    );
  }

  function getStrings() {
    const lang = getLang();
    return I18N[lang] || I18N[lang.split("-")[0]] || I18N.en;
  }

  const CSS = `
    #sp-chat-root {
      --sp-bg: #ffffff;
      --sp-surface: #0b0b18;
      --sp-text: #01010b;
      --sp-muted: #6f7285;
      --sp-primary: #01010b;
      --sp-primary-text: #ffffff;
      --sp-border: #e0e0e2;
      font-family: inherit;
      font-size: 14px;
      color: var(--sp-text);
      position: fixed;
      right: 24px;
      bottom: 24px;
      z-index: 9500;
    }
    #sp-chat-root * {
      box-sizing: border-box;
      font-family: inherit;
    }
    #sp-chat-root .sp-chat-toggle {
      background: var(--sp-primary);
      color: var(--sp-primary-text);
      border: 1px solid var(--sp-border);
      border-radius: 4px;
      height: 52px;
      padding: 0 24px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
    }
    #sp-chat-root .sp-chat-toggle:hover,
    #sp-chat-root .sp-chat-toggle:focus-visible {
      background: var(--sp-bg);
      color: var(--sp-text);
      border-color: var(--sp-text);
      outline: none;
    }
    #sp-chat-root .sp-chat-panel {
      display: none;
      flex-direction: column;
      width: 360px;
      height: 500px;
      background: var(--sp-bg);
      color: var(--sp-text);
      border: 1px solid var(--sp-border);
      border-radius: 0;
    }
    #sp-chat-root.sp-chat-open .sp-chat-toggle {
      display: none;
    }
    #sp-chat-root.sp-chat-open .sp-chat-panel {
      display: flex;
    }
    #sp-chat-root .sp-chat-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 14px;
      border-bottom: 1px solid var(--sp-border);
      background: var(--sp-bg);
    }
    #sp-chat-root .sp-chat-title {
      font-size: 14px;
      font-weight: 700;
    }
    #sp-chat-root .sp-chat-close {
      background: var(--sp-bg);
      color: var(--sp-text);
      border: 1px solid var(--sp-border);
      border-radius: 0;
      padding: 4px 10px;
      font-size: 12px;
      cursor: pointer;
    }
    #sp-chat-root .sp-chat-messages {
      flex: 1;
      overflow-y: auto;
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    #sp-chat-root .sp-chat-msg {
      padding: 10px 12px;
      border: 1px solid var(--sp-border);
      border-radius: 0;
      font-size: 14px;
      line-height: 1.45;
      max-width: 85%;
      white-space: pre-wrap;
      word-wrap: break-word;
    }
    #sp-chat-root .sp-chat-msg-user {
      align-self: flex-end;
      background: var(--sp-primary);
      color: var(--sp-primary-text);
    }
    #sp-chat-root .sp-chat-msg-bot {
      align-self: flex-start;
      background: var(--sp-surface);
      color: var(--sp-primary-text);
    }
    #sp-chat-root .sp-chat-quick {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 0 12px 10px;
      flex-shrink: 0;
    }
    #sp-chat-root .sp-chat-quick-btn {
      width: 100%;
      text-align: left;
      background: var(--sp-bg);
      color: var(--sp-text);
      border: 1px solid var(--sp-border);
      border-radius: 0;
      padding: 8px 12px;
      font-size: 13px;
      cursor: pointer;
    }
    #sp-chat-root .sp-chat-privacy {
      padding: 6px 12px;
      font-size: 12px;
      color: var(--sp-muted);
      border-top: 1px solid var(--sp-border);
      flex-shrink: 0;
    }
    #sp-chat-root .sp-chat-form {
      display: flex;
      border-top: 1px solid var(--sp-border);
      flex-shrink: 0;
    }
    #sp-chat-root .sp-chat-input {
      flex: 1;
      border: none;
      padding: 10px 12px;
      font-size: 14px;
      background: var(--sp-bg);
      color: var(--sp-text);
      outline: none;
    }
    #sp-chat-root .sp-chat-send {
      background: var(--sp-primary);
      color: var(--sp-primary-text);
      border: none;
      border-left: 1px solid var(--sp-border);
      border-radius: 0;
      padding: 10px 16px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
    }
    #sp-chat-root .sp-chat-lead-form {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 12px;
      border: 1px solid var(--sp-border);
      background: var(--sp-bg);
      color: var(--sp-text);
      width: 100%;
    }
    #sp-chat-root .sp-chat-lead-title {
      font-size: 14px;
      font-weight: 700;
      margin-bottom: 2px;
    }
    #sp-chat-root .sp-chat-lead-field {
      width: 100%;
      padding: 8px 10px;
      border: 1px solid var(--sp-border);
      border-radius: 0;
      background: var(--sp-bg);
      color: var(--sp-text);
      font-size: 13px;
    }
    #sp-chat-root .sp-chat-lead-consent {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      font-size: 12px;
      line-height: 1.35;
      cursor: pointer;
    }
    #sp-chat-root .sp-chat-lead-err {
      font-size: 12px;
      color: var(--sp-text);
      font-weight: 600;
    }
    #sp-chat-root .sp-chat-lead-actions {
      display: flex;
      gap: 8px;
    }
    #sp-chat-root .sp-chat-lead-submit {
      flex: 1;
      background: var(--sp-primary);
      color: var(--sp-primary-text);
      border: 1px solid var(--sp-border);
      border-radius: 0;
      padding: 8px 12px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    #sp-chat-root .sp-chat-lead-cancel {
      background: var(--sp-bg);
      color: var(--sp-text);
      border: 1px solid var(--sp-border);
      border-radius: 0;
      padding: 8px 12px;
      font-size: 13px;
      cursor: pointer;
    }
    @media (max-width: 768px) {
      #sp-chat-root {
        right: 12px;
        bottom: 12px;
      }
      #sp-chat-root.sp-chat-open {
        left: 0;
        right: 0;
        bottom: 0;
        top: 0;
        width: 100%;
        height: 100%;
        max-width: 100vw;
        box-sizing: border-box;
      }
      #sp-chat-root .sp-chat-panel {
        width: 100%;
        height: 100%;
        max-width: 100vw;
        box-sizing: border-box;
      }
    }
  `;

  function init() {
    const style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);

    const root = document.createElement("div");
    root.id = "sp-chat-root";
    root.setAttribute("data-no-translate", "true");
    root.setAttribute("translate", "no");
    root.setAttribute("data-no-translate", "true");

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "sp-chat-toggle";

    const panel = document.createElement("div");
    panel.className = "sp-chat-panel";

    const header = document.createElement("div");
    header.className = "sp-chat-header";
    const title = document.createElement("span");
    title.className = "sp-chat-title";
    title.textContent = "Spait AI";
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "sp-chat-close";
    header.appendChild(title);
    header.appendChild(closeBtn);

    const messagesEl = document.createElement("div");
    messagesEl.className = "sp-chat-messages";

    const quickEl = document.createElement("div");
    quickEl.className = "sp-chat-quick";

    const privacyEl = document.createElement("div");
    privacyEl.className = "sp-chat-privacy";

    const form = document.createElement("form");
    form.className = "sp-chat-form";
    const input = document.createElement("input");
    input.type = "text";
    input.className = "sp-chat-input";
    const sendBtn = document.createElement("button");
    sendBtn.type = "submit";
    sendBtn.className = "sp-chat-send";
    form.appendChild(input);
    form.appendChild(sendBtn);

    panel.appendChild(header);
    panel.appendChild(messagesEl);
    panel.appendChild(quickEl);
    panel.appendChild(privacyEl);
    panel.appendChild(form);

    root.appendChild(toggleBtn);
    root.appendChild(panel);
    document.body.appendChild(root);

    function applyWidgetLanguage() {
      const raw = (document.documentElement.lang || getLang() || "en").toLowerCase();
      const base = raw.split("-")[0];
      const code = I18N[raw] ? raw : I18N[base] ? base : "en";
      const s = I18N[code] || I18N.en;

      panel.dir = code === "ar" ? "rtl" : "ltr";
      toggleBtn.textContent = s.chat || I18N.en.chat;
      closeBtn.textContent = s.close || I18N.en.close;
      closeBtn.setAttribute("aria-label", s.close || I18N.en.close);
      input.placeholder = s.placeholder || I18N.en.placeholder;
      sendBtn.textContent = s.send || I18N.en.send;
      privacyEl.textContent = s.privacy || I18N.en.privacy;

      const quickBtns = quickEl.querySelectorAll(".sp-chat-quick-btn");
      (s.quick || I18N.en.quick).forEach((q, idx) => {
        if (quickBtns[idx]) quickBtns[idx].textContent = q;
      });

      if (messagesEl.querySelectorAll(".sp-chat-msg-user").length === 0) {
        const firstBot = messagesEl.querySelector(".sp-chat-msg-bot");
        if (firstBot) firstBot.textContent = s.greeting || I18N.en.greeting;
      }

      const formBox = messagesEl.querySelector(".sp-chat-lead-form");
      if (formBox) {
        const titleEl = formBox.querySelector(".sp-chat-lead-title");
        if (titleEl) titleEl.textContent = s.formTitle || I18N.en.formTitle;
        const fields = formBox.querySelectorAll(".sp-chat-lead-field");
        if (fields[0]) fields[0].placeholder = `${s.name || I18N.en.name} *`;
        if (fields[1]) fields[1].placeholder = `${s.email || I18N.en.email} *`;
        if (fields[2]) fields[2].placeholder = s.phone || I18N.en.phone;
        if (fields[3]) fields[3].placeholder = s.company || I18N.en.company;
        if (fields[5]) fields[5].placeholder = `${s.message || I18N.en.message} *`;
        const consentSpan = formBox.querySelector(".sp-chat-lead-consent span");
        if (consentSpan) consentSpan.textContent = s.consent || I18N.en.consent;
        const subBtn = formBox.querySelector('button[type="submit"]');
        if (subBtn) subBtn.textContent = s.submit || I18N.en.submit;
        const canBtn = formBox.querySelector('button[type="button"]');
        if (canBtn) canBtn.textContent = s.cancel || I18N.en.cancel;
      }
    }

    if ("MutationObserver" in window) {
      const langObserver = new MutationObserver(() => applyWidgetLanguage());
      langObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["lang"],
      });
    }
    applyWidgetLanguage();

    const history = [];
    let busy = false;

    function addMessage(role, text) {
      const div = document.createElement("div");
      div.className = `sp-chat-msg ${role === "user" ? "sp-chat-msg-user" : "sp-chat-msg-bot"}`;
      div.textContent = text;
      messagesEl.appendChild(div);
      messagesEl.scrollTop = messagesEl.scrollHeight;
      return div;
    }

    function renderMessageText(el, text) {
      el.textContent = "";
      const urlRe = /(https?:\/\/[^\s<>"')\]]+)/g;
      let lastIdx = 0;
      let m;
      while ((m = urlRe.exec(text)) !== null) {
        if (m.index > lastIdx) {
          el.appendChild(document.createTextNode(text.slice(lastIdx, m.index)));
        }
        const rawUrl = m[1];
        let isAllowed = false;
        try {
          const parsed = new URL(rawUrl);
          isAllowed = parsed.hostname === "spaitinfotech.com" || parsed.hostname.endsWith(".spaitinfotech.com");
        } catch {}
        if (isAllowed) {
          const a = document.createElement("a");
          a.href = rawUrl;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          a.textContent = rawUrl;
          a.style.color = "inherit";
          a.style.textDecoration = "underline";
          a.style.overflowWrap = "anywhere";
          a.style.wordBreak = "break-word";
          el.appendChild(a);
        } else {
          el.appendChild(document.createTextNode(rawUrl));
        }
        lastIdx = urlRe.lastIndex;
      }
      if (lastIdx < text.length) {
        el.appendChild(document.createTextNode(text.slice(lastIdx)));
      }
    }

    function showContactForm(prefillMsg) {
      if (messagesEl.querySelector(".sp-chat-lead-form")) return;
      quickEl.style.display = "none";

      const box = document.createElement("form");
      box.className = "sp-chat-lead-form";
      box.noValidate = true;

      const s = getStrings();
      const heading = document.createElement("div");
      heading.className = "sp-chat-lead-title";
      heading.textContent = s.formTitle;

      const mkInput = (type, placeholder, required) => {
        const el = document.createElement("input");
        el.type = type;
        el.className = "sp-chat-lead-field";
        el.placeholder = placeholder + (required ? " *" : "");
        return el;
      };

      const nameIn = mkInput("text", s.name, true);
      const emailIn = mkInput("email", s.email, true);
      const phoneIn = mkInput("tel", s.phone, false);
      const companyIn = mkInput("text", s.company, false);

      const serviceSel = document.createElement("select");
      serviceSel.className = "sp-chat-lead-field";
      [
        "Software Development",
        "IT Staffing",
        "Cloud",
        "Data Analytics",
        "Cyber Security",
        "IT Consulting",
        "Other",
      ].forEach((svc) => {
        const opt = document.createElement("option");
        opt.value = svc;
        opt.textContent = svc;
        serviceSel.appendChild(opt);
      });

      const msgIn = document.createElement("textarea");
      msgIn.className = "sp-chat-lead-field";
      msgIn.rows = 3;
      msgIn.placeholder = `${s.message} *`;
      if (
        typeof prefillMsg === "string" &&
        prefillMsg.trim() &&
        !/@/.test(prefillMsg) &&
        !/\d{7,}/.test(prefillMsg.replace(/[\s\-().+]/g, ""))
      ) {
        msgIn.value = prefillMsg.trim();
      }

      const hpIn = document.createElement("input");
      hpIn.type = "text";
      hpIn.style.display = "none";
      hpIn.tabIndex = -1;
      hpIn.autocomplete = "off";

      const consentLabel = document.createElement("label");
      consentLabel.className = "sp-chat-lead-consent";
      const consentCb = document.createElement("input");
      consentCb.type = "checkbox";
      const consentText = document.createElement("span");
      consentText.textContent = s.consent;
      consentLabel.appendChild(consentCb);
      consentLabel.appendChild(consentText);

      const errEl = document.createElement("div");
      errEl.className = "sp-chat-lead-err";

      const actions = document.createElement("div");
      actions.className = "sp-chat-lead-actions";
      const submitBtn = document.createElement("button");
      submitBtn.type = "submit";
      submitBtn.className = "sp-chat-lead-submit";
      submitBtn.textContent = s.submit;
      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "sp-chat-lead-cancel";
      cancelBtn.textContent = s.cancel;
      actions.appendChild(submitBtn);
      actions.appendChild(cancelBtn);

      box.appendChild(heading);
      box.appendChild(nameIn);
      box.appendChild(emailIn);
      box.appendChild(phoneIn);
      box.appendChild(companyIn);
      box.appendChild(serviceSel);
      box.appendChild(msgIn);
      box.appendChild(hpIn);
      box.appendChild(consentLabel);
      box.appendChild(errEl);
      box.appendChild(actions);

      cancelBtn.addEventListener("click", () => box.remove());

      box.addEventListener("submit", async (e) => {
        e.preventDefault();
        errEl.textContent = "";
        const leadEndpoint = CHAT_ENDPOINT.replace(/\/chat$/, "/lead");
        submitBtn.disabled = true;
        try {
          const res = await fetch(leadEndpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: nameIn.value,
              email: emailIn.value,
              phone: phoneIn.value,
              company: companyIn.value,
              service: serviceSel.value,
              message: msgIn.value,
              consent: consentCb.checked,
              hp: hpIn.value,
            }),
          });
          const data = await res.json();
          if (!res.ok) {
            errEl.textContent = data.error || s.formErr;
            submitBtn.disabled = false;
            return;
          }
          box.remove();
          addMessage("assistant", data.message || "Thank you. Our team will contact you.");
        } catch {
          errEl.textContent = "Unable to submit right now. Please try again.";
          submitBtn.disabled = false;
        }
      });

      messagesEl.appendChild(box);
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    function applyLocale() {
      const s = getStrings();
      toggleBtn.textContent = s.chat;
      closeBtn.textContent = s.close;
      sendBtn.textContent = s.send;
      input.placeholder = s.placeholder;
      privacyEl.textContent = s.privacy;

      quickEl.innerHTML = "";
      s.quick.forEach((label, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "sp-chat-quick-btn";
        btn.textContent = label;
        btn.addEventListener("click", () => {
          if (idx === 3) {
            showContactForm();
          } else {
            sendUserMessage(label);
          }
        });
        quickEl.appendChild(btn);
      });
    }

    async function sendUserMessage(text) {
      const trimmed = (text || "").trim();
      if (!trimmed || busy) return;
      quickEl.style.display = "none";
      busy = true;
      input.value = "";
      addMessage("user", trimmed);
      history.push({ role: "user", content: trimmed });

      const s = getStrings();
      const typingEl = addMessage("assistant", s.typing);

      const streamEndpoint = CHAT_ENDPOINT.replace(/\/chat$/, "/chat/stream");
      try {
        const res = await fetch(streamEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: history,
            lang: getLang(),
          }),
        });
        if (!res.ok || !res.body) {
          throw new Error(`HTTP ${res.status}`);
        }
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let fullReply = "";
        typingEl.textContent = "";

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n\n");
          buffer = lines.pop() || "";
          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            const payload = JSON.parse(line.slice(6));
            if (payload.show_form) {
              showContactForm(text);
            } else if (payload.chunk) {
              fullReply += payload.chunk;
              renderMessageText(typingEl, fullReply);
              messagesEl.scrollTop = messagesEl.scrollHeight;
            } else if (payload.error) {
              fullReply = s.error;
              typingEl.textContent = fullReply;
              showContactForm(text);
            }
          }
        }
        if (!fullReply) {
          fullReply = s.error;
          typingEl.textContent = fullReply;
          showContactForm(text);
        }
        history.push({ role: "assistant", content: fullReply });
      } catch {
        typingEl.textContent = s.error;
        showContactForm(text);
      } finally {
        busy = false;
        messagesEl.scrollTop = messagesEl.scrollHeight;
      }
    }

    toggleBtn.addEventListener("click", () => {
      root.classList.add("sp-chat-open");
      if (messagesEl.children.length === 0) {
        addMessage("assistant", getStrings().greeting);
      }
      input.focus();
    });

    closeBtn.addEventListener("click", () => {
      root.classList.remove("sp-chat-open");
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      sendUserMessage(input.value);
    });

    const langObserver = new MutationObserver(() => {
      applyLocale();
    });
    langObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["lang"],
    });

    applyLocale();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

