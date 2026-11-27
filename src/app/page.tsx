"use client";

import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/lib/supabase";
import {
  WOW_CLASSES,
  DAYS_OF_WEEK,
  DIFFICULTY_GOALS,
  RaidRole,
  getClassColor,
} from "@/lib/wowData";
import { Shield, Heart, Swords, Wand2, LogIn, LogOut, Save, Filter } from "lucide-react";

interface RosterEntry {
  id: string;
  user_id: string;
  discord_name: string;
  character_name: string;
  main_class: string;
  main_spec: string;
  primary_role: RaidRole;
  alt_character_name: string | null;
  alt_class: string | null;
  alt_spec: string | null;
  raid_days: string[];
  raid_times: string;
  difficulty_goal: string;
  notes: string | null;
  updated_at: string;
}

export default function GuildRosterApp() {
  const [user, setUser] = useState<any>(null);
  const [roster, setRoster] = useState<RosterEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  // Filters for the public roster table
  const [filterGoal, setFilterGoal] = useState<string>("All");
  const [filterDay, setFilterDay] = useState<string>("All");
  const [filterRole, setFilterRole] = useState<string>("All");

  // Form state
  const [characterName, setCharacterName] = useState("");
  const [mainClass, setMainClass] = useState(WOW_CLASSES[0].name);
  const [mainSpec, setMainSpec] = useState(WOW_CLASSES[0].specs[0].name);
  const [primaryRole, setPrimaryRole] = useState<RaidRole>(WOW_CLASSES[0].specs[0].role);
  const [altCharacterName, setAltCharacterName] = useState("");
  const [altClass, setAltClass] = useState("");
  const [altSpec, setAltSpec] = useState("");
  const [raidDays, setRaidDays] = useState<string[]>(["Tuesday", "Thursday"]);
  const [raidTimes, setRaidTimes] = useState("8:00 PM - 11:00 PM EST");
  const [difficultyGoal, setDifficultyGoal] = useState(DIFFICULTY_GOALS[2]);
  const [notes, setNotes] = useState("");

  const selectedMainClassObj = WOW_CLASSES.find((c) => c.name === mainClass)!;
  const selectedAltClassObj = WOW_CLASSES.find((c) => c.name === altClass);

  // Sync user & load roster
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    fetchRoster();
    return () => listener.subscription.unsubscribe();
  }, []);

  // Pre-fill form if logged-in user already submitted
  useEffect(() => {
    if (!user || roster.length === 0) return;
    const existing = roster.find((r) => r.user_id === user.id);
    if (existing) {
      setCharacterName(existing.character_name);
      setMainClass(existing.main_class);
      setMainSpec(existing.main_spec);
      setPrimaryRole(existing.primary_role);
      setAltCharacterName(existing.alt_character_name || "");
      setAltClass(existing.alt_class || "");
      setAltSpec(existing.alt_spec || "");
      setRaidDays(existing.raid_days || []);
      setRaidTimes(existing.raid_times || "");
      setDifficultyGoal(existing.difficulty_goal);
      setNotes(existing.notes || "");
    }
  }, [user, roster]);

  async function fetchRoster() {
    setLoading(true);
    const { data, error } = await supabase
      .from("roster_signups")
      .select("*")
      .order("primary_role", { ascending: true })
      .order("main_class", { ascending: true });
    if (!error && data) setRoster(data as RosterEntry[]);
    setLoading(false);
  }

  async function signInWithDiscord() {
    await supabase.auth.signInWithOAuth({
      provider: "discord",
      options: { redirectTo: window.location.origin },
    });
  }

  async function signOut() {
    await supabase.auth.signOut();
  }

  function handleMainClassChange(newClass: string) {
    setMainClass(newClass);
    const cls = WOW_CLASSES.find((c) => c.name === newClass)!;
    setMainSpec(cls.specs[0].name);
    setPrimaryRole(cls.specs[0].role);
  }

  function handleMainSpecChange(newSpec: string) {
    setMainSpec(newSpec);
    const spec = selectedMainClassObj.specs.find((s) => s.name === newSpec);
    if (spec) setPrimaryRole(spec.role);
  }

  function handleAltClassChange(newAltClass: string) {
    setAltClass(newAltClass);
    if (!newAltClass) {
      setAltSpec("");
      return;
    }
    const cls = WOW_CLASSES.find((c) => c.name === newAltClass)!;
    setAltSpec(cls.specs[0].name);
  }

  function toggleDay(day: string) {
    setRaidDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (!characterName.trim()) {
      setStatusMsg("Please enter your main character name.");
      return;
    }
    if (raidDays.length === 0) {
      setStatusMsg("Please select at least one available raid day.");
      return;
    }

    setSaving(true);
    setStatusMsg("");

    const discordName =
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.email ||
      "Guild Member";

    const payload = {
      user_id: user.id,
      discord_name: discordName,
      character_name: characterName.trim(),
      main_class: mainClass,
      main_spec: mainSpec,
      primary_role: primaryRole,
      alt_character_name: altCharacterName.trim() || null,
      alt_class: altClass || null,
      alt_spec: altClass ? altSpec : null,
      raid_days: raidDays,
      raid_times: raidTimes.trim(),
      difficulty_goal: difficultyGoal,
      notes: notes.trim() || null,
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase
      .from("roster_signups")
      .upsert(payload, { onConflict: "user_id" });

    setSaving(false);
    if (error) {
      setStatusMsg(`Error saving: ${error.message}`);
    } else {
      setStatusMsg("Roster signup saved!");
      fetchRoster();
    }
  }

  const filteredRoster = useMemo(() => {
    return roster.filter((entry) => {
      if (filterGoal !== "All" && entry.difficulty_goal !== filterGoal) return false;
      if (filterRole !== "All" && entry.primary_role !== filterRole) return false;
      if (filterDay !== "All" && !entry.raid_days.includes(filterDay)) return false;
      return true;
    });
  }, [roster, filterGoal, filterDay, filterRole]);

  const roleCounts = useMemo(() => {
    const counts = { Tank: 0, Healer: 0, "Melee DPS": 0, "Ranged DPS": 0 };
    filteredRoster.forEach((r) => {
      if (counts[r.primary_role] !== undefined) counts[r.primary_role]++;
    });
    return counts;
  }, [filteredRoster]);

  const dayCounts = useMemo(() => {
    const map: Record<string, number> = {};
    DAYS_OF_WEEK.forEach((d) => (map[d] = 0));
    roster.forEach((r) => {
      r.raid_days.forEach((d) => {
        if (map[d] !== undefined) map[d]++;
      });
    });
    return map;
  }, [roster]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-amber-400">
              Next Raid Season — Guild Roster Signup
            </h1>
            <p className="text-xs text-slate-400">
              Submit your Main, Alt, Role, Raid Availability & Difficulty Goal
            </p>
          </div>
          {user ? (
            <div className="flex items-center gap-3">
              <span className="text-sm text-slate-300 hidden sm:inline">
                Signed in as{" "}
                <strong>
                  {user.user_metadata?.full_name || user.user_metadata?.name}
                </strong>
              </span>
              <button
                onClick={signOut}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm"
              >
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            </div>
          ) : (
            <button
              onClick={signInWithDiscord}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 font-medium text-sm"
            >
              <LogIn className="w-4 h-4" /> Sign in with Discord
            </button>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-xl p-6 h-fit">
          <h2 className="text-lg font-semibold mb-4">Your Season Signup</h2>

          {!user ? (
            <div className="text-center py-8 space-y-4">
              <p className="text-sm text-slate-400">
                Sign in with Discord to submit or edit your raid season preferences.
              </p>
              <button
                onClick={signInWithDiscord}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 font-medium text-sm"
              >
                <LogIn className="w-4 h-4" /> Continue with Discord
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Main Character Name *
                </label>
                <input
                  type="text"
                  required
                  value={characterName}
                  onChange={(e) => setCharacterName(e.target.value)}
                  placeholder="e.g., Arthas-Area52"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Main Class *
                  </label>
                  <select
                    value={mainClass}
                    onChange={(e) => handleMainClassChange(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm"
                  >
                    {WOW_CLASSES.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Main Spec *
                  </label>
                  <select
                    value={mainSpec}
                    onChange={(e) => handleMainSpecChange(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm"
                  >
                    {selectedMainClassObj.specs.map((s) => (
                      <option key={s.name} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Primary Role *
                </label>
                <select
                  value={primaryRole}
                  onChange={(e) => setPrimaryRole(e.target.value as RaidRole)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm"
                >
                  <option value="Tank">Tank</option>
                  <option value="Healer">Healer</option>
                  <option value="Melee DPS">Melee DPS</option>
                  <option value="Ranged DPS">Ranged DPS</option>
                </select>
              </div>

              <div className="pt-2 border-t border-slate-800">
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Alt Character Name (Optional)
                </label>
                <input
                  type="text"
                  value={altCharacterName}
                  onChange={(e) => setAltCharacterName(e.target.value)}
                  placeholder="Optional backup character"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm mb-3"
                />
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">
                      Alt Class
                    </label>
                    <select
                      value={altClass}
                      onChange={(e) => handleAltClassChange(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm"
                    >
                      <option value="">None</option>
                      {WOW_CLASSES.map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">
                      Alt Spec
                    </label>
                    <select
                      value={altSpec}
                      disabled={!altClass}
                      onChange={(e) => setAltSpec(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm disabled:opacity-40"
                    >
                      {selectedAltClassObj?.specs.map((s) => (
                        <option key={s.name} value={s.name}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800">
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Raid Difficulty Goal *
                </label>
                <select
                  value={difficultyGoal}
                  onChange={(e) => setDifficultyGoal(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm"
                >
                  {DIFFICULTY_GOALS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-2">
                  Available Raid Days *
                </label>
                <div className="flex flex-wrap gap-2">
                  {DAYS_OF_WEEK.map((day) => {
                    const active = raidDays.includes(day);
                    return (
                      <button
                        type="button"
                        key={day}
                        onClick={() => toggleDay(day)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium border transition ${
                          active
                            ? "bg-amber-500/20 border-amber-500 text-amber-300"
                            : "bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700"
                        }`}
                      >
                        {day.slice(0, 3)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Available Raid Times *
                </label>
                <input
                  type="text"
                  required
                  value={raidTimes}
                  onChange={(e) => setRaidTimes(e.target.value)}
                  placeholder="e.g., 8:00 PM - 11:00 PM EST"
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Notes (Off-spec willingness, late days, etc.)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Willing to flex healer on prog..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                {saving ? "Saving..." : "Save Roster Signup"}
              </button>

              {statusMsg && (
                <p className="text-xs text-center text-emerald-400">{statusMsg}</p>
              )}
            </form>
          )}
        </section>

        <section className="lg:col-span-8 space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
              <div className="flex items-center gap-2 text-blue-400 text-xs font-medium">
                <Shield className="w-4 h-4" /> Tanks
              </div>
              <p className="text-2xl font-bold mt-1">{roleCounts.Tank}</p>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
              <div className="flex items-center gap-2 text-emerald-400 text-xs font-medium">
                <Heart className="w-4 h-4" /> Healers
              </div>
              <p className="text-2xl font-bold mt-1">{roleCounts.Healer}</p>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
              <div className="flex items-center gap-2 text-rose-400 text-xs font-medium">
                <Swords className="w-4 h-4" /> Melee DPS
              </div>
              <p className="text-2xl font-bold mt-1">{roleCounts["Melee DPS"]}</p>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
              <div className="flex items-center gap-2 text-purple-400 text-xs font-medium">
                <Wand2 className="w-4 h-4" /> Ranged DPS
              </div>
              <p className="text-2xl font-bold mt-1">{roleCounts["Ranged DPS"]}</p>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <p className="text-xs font-medium text-slate-400 mb-3">
              Guild Availability by Day ({roster.length} total signups)
            </p>
            <div className="grid grid-cols-7 gap-2 text-center">
              {DAYS_OF_WEEK.map((day) => (
                <button
                  key={day}
                  onClick={() => setFilterDay(filterDay === day ? "All" : day)}
                  className={`p-2 rounded-lg border transition ${
                    filterDay === day
                      ? "bg-amber-500/20 border-amber-500"
                      : "bg-slate-950 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  <div className="text-xs text-slate-400">{day.slice(0, 3)}</div>
                  <div className="text-base font-bold text-slate-100">
                    {dayCounts[day]}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 bg-slate-900 border border-slate-800 rounded-xl p-3">
            <Filter className="w-4 h-4 text-slate-400 ml-1" />
            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs"
            >
              <option value="All">All Roles</option>
              <option value="Tank">Tanks</option>
              <option value="Healer">Healers</option>
              <option value="Melee DPS">Melee DPS</option>
              <option value="Ranged DPS">Ranged DPS</option>
            </select>

            <select
              value={filterGoal}
              onChange={(e) => setFilterGoal(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs"
            >
              <option value="All">All Difficulty Goals</option>
              {DIFFICULTY_GOALS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>

            <select
              value={filterDay}
              onChange={(e) => setFilterDay(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs"
            >
              <option value="All">All Days</option>
              {DAYS_OF_WEEK.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            {(filterRole !== "All" || filterGoal !== "All" || filterDay !== "All") && (
              <button
                onClick={() => {
                  setFilterRole("All");
                  setFilterGoal("All");
                  setFilterDay("All");
                }}
                className="text-xs text-amber-400 hover:underline ml-auto pr-2"
              >
                Reset Filters
              </button>
            )}
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
            {loading ? (
              <p className="p-8 text-center text-sm text-slate-400">Loading roster...</p>
            ) : filteredRoster.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-400">
                No signups match the selected filters yet.
              </p>
            ) : (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs text-slate-400 bg-slate-950/50">
                    <th className="py-3 px-4">Player / Main</th>
                    <th className="py-3 px-4">Role & Spec</th>
                    <th className="py-3 px-4">Alt</th>
                    <th className="py-3 px-4">Goal</th>
                    <th className="py-3 px-4">Days & Times</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {filteredRoster.map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-800/30">
                      <td className="py-3 px-4">
                        <div
                          className="font-semibold"
                          style={{ color: getClassColor(entry.main_class) }}
                        >
                          {entry.character_name}
                        </div>
                        <div className="text-xs text-slate-400">
                          @{entry.discord_name}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium">
                          {entry.main_spec} {entry.main_class}
                        </div>
                        <div className="text-xs text-slate-400">
                          {entry.primary_role}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {entry.alt_class ? (
                          <div>
                            <span
                              className="font-medium"
                              style={{ color: getClassColor(entry.alt_class) }}
                            >
                              {entry.alt_spec} {entry.alt_class}
                            </span>
                            {entry.alt_character_name && (
                              <div className="text-slate-400">
                                ({entry.alt_character_name})
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-500">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                            entry.difficulty_goal.includes("Mythic")
                              ? "bg-purple-500/20 text-purple-300 border border-purple-500/30"
                              : "bg-sky-500/20 text-sky-300 border border-sky-500/30"
                          }`}
                        >
                          {entry.difficulty_goal}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <div className="font-medium text-slate-200">
                          {entry.raid_days.map((d) => d.slice(0, 3)).join(", ")}
                        </div>
                        <div className="text-slate-400">{entry.raid_times}</div>
                        {entry.notes && (
                          <div className="text-slate-500 italic mt-0.5">
                            "{entry.notes}"
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}