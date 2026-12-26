extends Node
## Every sound is synthesized at start-up, so the game ships with no audio files.

const RATE := 22050
var _players: Array[AudioStreamPlayer] = []
var _streams := {}
var _loop: AudioStreamPlayer
var _drone: AudioStreamPlayer
var _music: AudioStreamPlayer
var _seed := 1

func _ready() -> void:
	for i in 14:
		var p := AudioStreamPlayer.new()
		add_child(p)
		_players.append(p)
	_loop = AudioStreamPlayer.new()
	add_child(_loop)
	_drone = AudioStreamPlayer.new()
	_drone.volume_db = -14.0
	add_child(_drone)
	_music = AudioStreamPlayer.new()
	_music.volume_db = -9.0
	add_child(_music)
	_streams["strong"] = _wav(_mix([_tone(150, 0.2, 0.55, "sine", 48), _noise(0.12, 0.35, 0.25), _tone(1320, 0.55, 0.1, "tri"), _tone(1980, 0.45, 0.05)]))
	_streams["fair"] = _wav(_mix([_tone(125, 0.15, 0.45, "sine", 55), _noise(0.1, 0.28, 0.2)]))
	_streams["weak"] = _wav(_mix([_noise(0.08, 0.22, 0.12), _tone(210, 0.08, 0.05, "sq", 150)]))
	_streams["blocked"] = _wav(_mix([_tone(2400, 0.12, 0.06, "sq", 1700), _tone(3150, 0.25, 0.07, "tri"), _noise(0.05, 0.2, 0.9)]))
	_streams["whoosh"] = _wav(_noise(0.17, 0.16, 0.08, 0.5))
	_streams["hurt"] = _wav(_mix([_tone(230, 0.28, 0.18, "saw", 80), _noise(0.15, 0.3, 0.1)]))
	_streams["roar"] = _wav(_roar())
	_streams["jump"] = _wav(_tone(300, 0.1, 0.08, "sine", 520))
	_streams["land"] = _wav(_noise(0.07, 0.25, 0.05))
	_streams["spell"] = _wav(_arp([523, 659, 784, 1046], 0.05, 0.35, 0.09))
	_streams["ward"] = _wav(_mix([_tone(660, 0.45, 0.12), _tone(990, 0.45, 0.07)]))
	_streams["spit"] = _wav(_mix([_noise(0.25, 0.25, 0.3, 0.06), _tone(180, 0.2, 0.06, "saw", 90)]))
	_streams["pop"] = _wav(_mix([_tone(420, 0.12, 0.2, "sine", 120), _noise(0.08, 0.2, 0.4)]))
	_streams["drip"] = _wav(_tone(1800, 0.13, 0.05, "sine", 700))
	_streams["win"] = _wav(_arp([392, 523, 659, 784, 1046], 0.12, 0.9, 0.09))
	_streams["step"] = _wav(_noise(0.05, 0.09, 0.06))
	_streams["page"] = _wav(_noise(0.22, 0.12, 0.35, 0.15))
	_streams["drink"] = _wav(_arp([392, 494, 587], 0.08, 0.4, 0.08))
	_streams["parry"] = _wav(_mix([_tone(1800, 0.3, 0.12, "tri", 1400), _tone(900, 0.4, 0.1, "sq", 600), _noise(0.06, 0.3, 0.9)]))
	_streams["ms"] = _murmur("ms")
	_streams["mr"] = _murmur("mr")
	_streams["tr"] = _murmur("tr")
	_streams["drone"] = _drone_loop()

func play(name: String, vol_db := 0.0, pitch := 1.0) -> void:
	var s = _streams.get(name)
	if s == null:
		return
	for p in _players:
		if not p.playing:
			p.stream = s
			p.volume_db = vol_db
			p.pitch_scale = pitch
			p.play()
			return
	_players[0].stream = s
	_players[0].play()

func loop(name: String) -> void:
	if name == "":
		_loop.stop()
		return
	_loop.stream = _streams.get(name)
	_loop.play()

func drone(on: bool) -> void:
	if on and not _drone.playing:
		_drone.stream = _streams["drone"]
		_drone.play()
	elif not on:
		_drone.stop()

## Fight music: war drums, a driving minor bass line and a plucked tune, built at first use.
func music(on: bool) -> void:
	if on and not _music.playing:
		if not _streams.has("battle"):
			_streams["battle"] = _battle_loop()
		_music.stream = _streams["battle"]
		_music.volume_db = -30.0
		_music.play()
		create_tween().tween_property(_music, "volume_db", -9.0, 1.2)
	elif not on and _music.playing:
		var tw := create_tween()
		tw.tween_property(_music, "volume_db", -40.0, 0.8)
		tw.tween_callback(_music.stop)

func _battle_loop() -> AudioStreamWAV:
	var bpm := 116.0
	var beat := 60.0 / bpm
	var beats := 32
	var n := int(beats * beat * RATE)
	var a := PackedFloat32Array()
	a.resize(n)
	var e := beat / 2.0
	# war drums: big hits on 1 and 3, rolling eighths into every 4th bar
	for b in beats:
		var bar_pos := b % 16
		if b % 4 == 0 or b % 4 == 2:
			_thump(b * beat, a, 0.55, 52.0, 0.22)
		if b % 2 == 1:
			_thump(b * beat, a, 0.22, 90.0, 0.08)
		if bar_pos >= 12:
			_thump(b * beat + e, a, 0.25, 70.0, 0.1)
	# bass ostinato (D minor), eighth notes
	var bass := [73.42, 73.42, 87.31, 73.42, 65.41, 73.42, 110.0, 98.0]
	var bass2 := [58.27, 58.27, 69.3, 58.27, 65.41, 58.27, 87.31, 77.78]
	for k in beats * 2:
		var bar := int(k / 8) % 4
		var f: float = (bass2 if bar == 2 else bass)[k % 8]
		var st := int(k * e * RATE)
		var len := int(e * 0.92 * RATE)
		var y := 0.0
		for i in len:
			if st + i >= n:
				break
			var tt := float(i) / RATE
			var saw := fmod(tt * f, 1.0) * 2.0 - 1.0
			y += (saw - y) * 0.09
			a[st + i] += y * 0.22 * exp(-tt * 5.0)
	# plucked tune over the top
	var tune := [293.66, 349.23, 440.0, 349.23, 523.25, 440.0, 392.0, 349.23, 293.66, 0.0, 349.23, 392.0, 440.0, 0.0, 587.33, 523.25]
	for k in beats:
		var f2: float = tune[k % 16]
		if f2 <= 0.0 or (k / 16 == 0 and k % 2 == 1):
			continue
		var st2 := int(k * beat * RATE)
		var len2 := int(beat * 1.4 * RATE)
		for i in len2:
			if st2 + i >= n:
				break
			var tt2 := float(i) / RATE
			var tri := absf(fmod(tt2 * f2, 1.0) * 4.0 - 2.0) - 1.0
			a[st2 + i] += tri * 0.09 * exp(-tt2 * 4.5)
	# low drone underneath
	for i in n:
		var t3 := float(i) / RATE
		a[i] += sin(TAU * 36.71 * t3) * 0.06 + sin(TAU * 73.42 * t3) * 0.03
	var w := _wav(a)
	w.loop_mode = AudioStreamWAV.LOOP_FORWARD
	w.loop_end = n
	return w

# --- synthesis -------------------------------------------------------------

func _rand() -> float:
	_seed = (_seed * 1103515245 + 12345) & 0x7fffffff
	return float(_seed) / 0x7fffffff * 2.0 - 1.0

func _tone(f0: float, dur: float, vol: float, wave := "sine", f1 := 0.0) -> PackedFloat32Array:
	var n := int(dur * RATE)
	var a := PackedFloat32Array()
	a.resize(n)
	var ph := 0.0
	for i in n:
		var t := float(i) / n
		var f := f0 if f1 <= 0.0 else f0 * pow(f1 / f0, t)
		ph += TAU * f / RATE
		var s := sin(ph)
		if wave == "tri":
			s = 2.0 / PI * asin(sin(ph))
		elif wave == "saw":
			s = fmod(ph / TAU, 1.0) * 2.0 - 1.0
		elif wave == "sq":
			s = 1.0 if sin(ph) >= 0.0 else -1.0
		var env := minf(1.0, i / 40.0) * pow(1.0 - t, 2.2)
		a[i] = s * vol * env
	return a

## cutoff 0..1 is a one-pole low-pass amount; sweep raises it over time.
func _noise(dur: float, vol: float, cutoff := 0.3, sweep := 0.0) -> PackedFloat32Array:
	var n := int(dur * RATE)
	var a := PackedFloat32Array()
	a.resize(n)
	var y := 0.0
	for i in n:
		var t := float(i) / n
		var k := clampf(cutoff + sweep * t, 0.01, 1.0)
		y += (_rand() - y) * k
		var env := minf(1.0, i / 30.0) * pow(1.0 - t, 1.8)
		a[i] = y * vol * env * (1.0 / sqrt(k))
	return a

func _arp(freqs: Array, gap: float, dur: float, vol: float) -> PackedFloat32Array:
	var parts := []
	for i in freqs.size():
		var pad := PackedFloat32Array()
		pad.resize(int(gap * i * RATE))
		pad.append_array(_tone(freqs[i], dur, vol, "tri"))
		parts.append(pad)
	return _mix(parts)

func _roar() -> PackedFloat32Array:
	var n := int(1.3 * RATE)
	var a := PackedFloat32Array()
	a.resize(n)
	var ph := 0.0
	var y := 0.0
	for i in n:
		var t := float(i) / n
		var f := 95.0 * pow(42.0 / 95.0, t) + sin(i * TAU * 18.0 / RATE) * 9.0
		ph += TAU * f / RATE
		var s := fmod(ph / TAU, 1.0) * 2.0 - 1.0
		s = s * 0.7 + _rand() * 0.3
		y += (s - y) * 0.12
		var env := minf(1.0, t * 8.0) * pow(1.0 - t, 1.3)
		a[i] = y * 0.9 * env
	return a

func _thump(at: float, a: PackedFloat32Array, amp: float, freq := 55.0, len := 0.07) -> void:
	var start := int(at * RATE)
	var n := int(len * RATE)
	for i in n:
		if start + i >= a.size():
			break
		var t := float(i) / n
		a[start + i] += sin(TAU * freq * i / RATE) * amp * pow(1.0 - t, 3.0) + _rand() * amp * 0.25 * pow(1.0 - t, 6.0)

## One heart cycle at 72 bpm, repeated. MS: loud S1, opening snap, diastolic rumble.
## MR: holosystolic blow. TR: holosystolic, swelling with each breath.
func _murmur(kind: String) -> AudioStreamWAV:
	var cyc := 0.83
	var cycles := 4
	var n := int(cyc * cycles * RATE)
	var a := PackedFloat32Array()
	a.resize(n)
	var y := 0.0
	for c in cycles:
		var t0 := c * cyc
		var breath := 0.45 + 0.55 * sin(PI * float(c) / (cycles - 1)) if kind == "tr" else 1.0
		if kind == "ms":
			_thump(t0, a, 0.9, 60.0)
			_thump(t0 + 0.32, a, 0.5, 70.0)
			_thump(t0 + 0.40, a, 0.45, 160.0, 0.03)
		else:
			_thump(t0, a, 0.45, 55.0)
			_thump(t0 + 0.34, a, 0.45, 70.0)
		for i in int(cyc * RATE):
			var idx := int(t0 * RATE) + i
			if idx >= n:
				break
			var t := float(i) / RATE
			var v := 0.0
			if kind == "ms" and t > 0.42 and t < 0.8:
				var k := (t - 0.42) / 0.38
				y += (_rand() - y) * 0.03
				v = y * (0.9 + k * 1.6) * 0.9
			elif kind != "ms" and t > 0.04 and t < 0.33:
				y += (_rand() - y) * (0.35 if kind == "mr" else 0.22)
				v = y * 0.28 * breath
			a[idx] += v
	var w := _wav(a)
	w.loop_mode = AudioStreamWAV.LOOP_FORWARD
	w.loop_begin = 0
	w.loop_end = n
	return w

func _drone_loop() -> AudioStreamWAV:
	var dur := 6.0
	var n := int(dur * RATE)
	var a := PackedFloat32Array()
	a.resize(n)
	var y := 0.0
	for i in n:
		var t := float(i) / RATE
		var s := 0.0
		for f in [55.0, 55.33, 82.5]:
			s += fmod(t * f, 1.0) * 2.0 - 1.0
		var k := 0.035 + 0.02 * sin(TAU * t / dur)
		y += (s / 3.0 - y) * k
		a[i] = y * 0.8
	var w := _wav(a)
	w.loop_mode = AudioStreamWAV.LOOP_FORWARD
	w.loop_end = n
	return w

func _mix(parts: Array) -> PackedFloat32Array:
	var n := 0
	for p in parts:
		n = maxi(n, p.size())
	var a := PackedFloat32Array()
	a.resize(n)
	for p in parts:
		for i in p.size():
			a[i] += p[i]
	return a

func _wav(a: PackedFloat32Array) -> AudioStreamWAV:
	var b := PackedByteArray()
	b.resize(a.size() * 2)
	for i in a.size():
		b.encode_s16(i * 2, int(clampf(a[i], -1.0, 1.0) * 32000.0))
	var w := AudioStreamWAV.new()
	w.format = AudioStreamWAV.FORMAT_16_BITS
	w.mix_rate = RATE
	w.stereo = false
	w.data = b
	return w
