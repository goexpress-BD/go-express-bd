
(function () {
  let sb = null;
  let user = null;

  const $ = (id) => document.getElementById(id);

  function say(id, message) {
    const el = $(id);
    if (el) el.textContent = message;
  }

  function setup() {
    if (!window.supabase) {
      say("auth", "ইন্টারনেট বা Supabase লাইব্রেরি লোড হয়নি। পেজ Refresh করুন।");
      return;
    }

    if (!window.GO_EXPRESS_CONFIG) {
      say("auth", "কনফিগারেশন ফাইল পাওয়া যায়নি।");
      return;
    }

    const config = window.GO_EXPRESS_CONFIG;

    if (!config.supabaseUrl || !config.supabasePublishableKey) {
      say("auth", "Supabase URL বা Publishable Key পাওয়া যায়নি।");
      return;
    }

    sb = window.supabase.createClient(
      config.supabaseUrl,
      config.supabasePublishableKey
    );

    sb.auth.onAuthStateChange((_event, session) => {
      user = session?.user || null;
      say("auth", user
        ? "লগইন সফল: " + user.email
        : "লগইন করা নেই।");
    });

    refresh();
  }

  async function refresh() {
    if (!sb) return;
    try {
      const { data, error } = await sb.auth.getUser();
      if (error) throw error;
      user = data.user;
      say("auth", user
        ? "লগইন: " + user.email
        : "লগইন করা নেই।");
    } catch (e) {
      say("auth", "অবস্থা যাচাই করা যায়নি: " + e.message);
    }
  }

  async function login() {
    if (!sb) {
      say("auth", "Supabase চালু হয়নি। পেজ Refresh করুন।");
      return;
    }

    const email = $("email").value.trim();
    const password = $("password").value;

    if (!email || !password) {
      say("auth", "ইমেইল ও পাসওয়ার্ড লিখুন।");
      return;
    }

    say("auth", "লগইন হচ্ছে...");

    try {
      const { data, error } = await sb.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      user = data.user;
      say("auth", "লগইন সফল: " + user.email);
    } catch (e) {
      say("auth", "লগইন হয়নি: " + e.message);
    }
  }

  async function signup() {
    if (!sb) return say("auth", "Supabase চালু হয়নি।");

    const email = $("email").value.trim();
    const password = $("password").value;

    if (!email || password.length < 8) {
      return say("auth", "ইমেইল দিন এবং কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড দিন।");
    }

    say("auth", "সাইন আপ হচ্ছে...");

    try {
      const { error } = await sb.auth.signUp({ email, password });
      if (error) throw error;
      say("auth", "সাইন আপ অনুরোধ হয়েছে। ইমেইল কনফার্মেশন দেখুন।");
    } catch (e) {
      say("auth", "সাইন আপ হয়নি: " + e.message);
    }
  }

  async function logout() {
    if (!sb) return say("auth", "Supabase চালু হয়নি।");

    try {
      const { error } = await sb.auth.signOut();
      if (error) throw error;
      user = null;
      say("auth", "লগআউট হয়েছে।");
    } catch (e) {
      say("auth", "লগআউট হয়নি: " + e.message);
    }
  }

  async function ride() {
    if (!sb) return say("result", "Supabase চালু হয়নি।");
    await refresh();
    if (!user) return say("result", "আগে লগইন করুন।");

    const pickup = $("pickup").value.trim();
    const dest = $("dest").value.trim();

    if (!pickup || !dest) {
      return say("result", "পিকআপ ও গন্তব্য লিখুন।");
    }

    try {
      const { error } = await sb.from("bookings").insert({
        user_id: user.id,
        service_type: $("kind").value,
        pickup_address: pickup,
        destination_address: dest
      });

      if (error) throw error;
      say("result", "রাইড বুকিং অনুরোধ জমা হয়েছে।");
    } catch (e) {
      say("result", "বুকিং হয়নি: " + e.message);
    }
  }

  async function parcel() {
    if (!sb) return say("parcelResult", "Supabase চালু হয়নি।");
    await refresh();
    if (!user) return say("parcelResult", "আগে লগইন করুন।");

    const payload = {
      user_id: user.id,
      tracking_number: "GEX" + Date.now(),
      sender_name: $("sn").value.trim(),
      sender_phone: $("sp").value.trim(),
      receiver_name: $("rn").value.trim(),
      receiver_phone: $("rp").value.trim(),
      pickup_address: $("pp").value.trim(),
      delivery_address: $("dp").value.trim()
    };

    try {
      const { error } = await sb.from("parcels").insert(payload);
      if (error) throw error;
      say("parcelResult", "পার্সেল জমা হয়েছে। ট্র্যাকিং নম্বর: " + payload.tracking_number);
    } catch (e) {
      say("parcelResult", "পার্সেল জমা হয়নি: " + e.message);
    }
  }

  async function tracking() {
    if (!sb) return say("trackResult", "Supabase চালু হয়নি।");
    await refresh();
    if (!user) return say("trackResult", "নিজের পার্সেল দেখতে লগইন করুন।");

    try {
      const { data, error } = await sb
        .from("parcels")
        .select("tracking_number,status")
        .eq("tracking_number", $("track").value.trim())
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;

      say("trackResult", data
        ? "নম্বর: " + data.tracking_number + "\nঅবস্থা: " + data.status
        : "এই অ্যাকাউন্টে নম্বরটি পাওয়া যায়নি।");
    } catch (e) {
      say("trackResult", "ট্র্যাকিং হয়নি: " + e.message);
    }
  }

  window.login = login;
  window.signup = signup;
  window.logout = logout;
  window.ride = ride;
  window.parcel = parcel;
  window.tracking = tracking;

  setup();
})();
