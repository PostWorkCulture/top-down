# Records the trackside announcer: every line below, spoken by a voice built into
# Windows and played through a loudspeaker effect. Needs ffmpeg. Run it again after
# changing a line or a driver's name:  powershell -File tools\announcer.ps1
param([string]$Voice = 'George', [string]$Out = '', [string]$Effect = 'highpass=f=240,lowpass=f=6500,equalizer=f=2300:t=q:w=0.9:g=4,acompressor=threshold=0.1:ratio=4:attack=4:release=110:makeup=2.5,aecho=1:0.8:88:0.1', [string]$Rate = '1.04', [string]$Pitch = '+6%')
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot; $out = if ($Out) { $Out } else { Join-Path $root 'src\announcer' }; $tmp = Join-Path ([IO.Path]::GetTempPath()) "announcer-$PID"
New-Item -ItemType Directory -Force $out, $tmp | Out-Null

$lines = [ordered]@{
  'lead' = 'You take the lead!'; 'lost' = "You've lost the lead!"; 'final' = 'This is the final lap!'; 'best' = "That's your best lap yet!"
  'crash-1' = 'Big crash!'; 'crash-2' = 'Ooh, that looked expensive!'; 'crash-3' = 'What a smash!'; 'pileup' = "It's a pile up!"; 'edge' = 'And over the edge you go!'
  'blocked' = 'You blocked it!'; 'double' = 'You got two of them!'; 'triple' = 'You got the lot of them!'; 'revenge' = 'Sweet revenge!'
  'gap-0' = 'Right behind the leader!'; 'gap-1' = 'One second behind the leader.'; 'gap-2' = 'Two seconds behind the leader.'; 'gap-3' = 'Three seconds behind the leader.'; 'gap-4' = 'Four seconds behind the leader.'; 'gap-5' = 'Five seconds behind the leader.'; 'gap-10' = 'A long way behind the leader. Keep pushing!'
  'clear-0' = 'Out in front, but only just!'; 'clear-1' = 'You lead by one second.'; 'clear-2' = 'You lead by two seconds.'; 'clear-3' = 'You lead by three seconds.'; 'clear-5' = 'Running away with it!'
  'through fence' = 'You went right through the fence!'; 'through tyres' = 'Right through the tyres!'; 'through wall' = 'Over the barrier you go!'; 'pieces' = 'Oh dear, your car is in pieces!'; 'roll-1' = 'Ooh, what a roll!'; 'roll-2' = "That one's gone right over!"; 'off' = "There's a car off the track!"
  'win' = 'You win!'; 'second' = 'Second place!'; 'third' = 'Third place!'; 'finish' = "And that's the race!"; 'close' = 'You win it by a whisker!'
}
$names = [regex]::Matches((Get-Content (Join-Path $root 'src\sim.js') -Raw -Encoding UTF8), "\{ name: '([^']+)', color") | ForEach-Object { $_.Groups[1].Value } | Where-Object { $_ -ne 'You' }
foreach ($n in $names) { $lines["got $n"] = "You got $n!"; $lines["by $n"] = "$n got you!"; $lines["crash $n"] = "Big crash for $n!"; $lines["lead $n"] = "$n takes the lead!"; $lines["flip $n"] = "You flipped $n!"; $lines["flipped by $n"] = "$n flipped you!"; $lines["off $n"] = "You knocked $n off the track!" }

Add-Type -AssemblyName System.Runtime.WindowsRuntime
[void][Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media, ContentType = WindowsRuntime]; [void][Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime]
$asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
function Wait-Op($op, $type) { $t = $asTask.MakeGenericMethod($type).Invoke($null, @($op)); $t.Wait(); $t.Result }
$talk = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$pick = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.DisplayName -match $Voice } | Select-Object -First 1
if (-not $pick) { throw "No voice called $Voice" }; $talk.Voice = $pick

$k = 0; $list = @(); $js = @(); $at = 0.0
foreach ($key in $lines.Keys) {
  $text = [Security.SecurityElement]::Escape($lines[$key])
  $ssml = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-GB'><prosody rate='$Rate' pitch='$Pitch' volume='loud'>$text</prosody></speak>"
  $s = Wait-Op ($talk.SynthesizeSsmlToStreamAsync($ssml)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
  $r = New-Object Windows.Storage.Streams.DataReader $s.GetInputStreamAt(0); [void](Wait-Op ($r.LoadAsync([uint32]$s.Size)) ([uint32])); $b = New-Object byte[] $s.Size; $r.ReadBytes($b)
  $raw = "$tmp\$k-raw.wav"; $wav = "$tmp\$k.wav"; [IO.File]::WriteAllBytes($raw, $b)
  # Trim, make it sound like a loudspeaker with one slap of echo, then level
  $trim = 'silenceremove=start_periods=1:start_threshold=-46dB,areverse,silenceremove=start_periods=1:start_threshold=-46dB,areverse'; $fx = "$trim,aresample=44100,apad=pad_dur=0.2,$Effect,loudnorm=I=-16:TP=-1.5:LRA=7,aresample=44100"
  & ffmpeg -v error -y -i $raw -af $fx -ac 1 -c:a pcm_s16le $wav; if ($LASTEXITCODE) { throw "ffmpeg failed on $key" }
  $len = [math]::Round(((Get-Item $wav).Length - 44) / 88200, 3); $list += "file '$($wav -replace '\\', '/')'"; $list += "file '$($tmp -replace '\\', '/')/gap.wav'"
  $js += "  $(ConvertTo-Json $key): [$([math]::Round($at, 3).ToString([cultureinfo]::InvariantCulture)), $($len.ToString([cultureinfo]::InvariantCulture))],"; $at += $len + 0.1; $k++
}
& ffmpeg -v error -y -f lavfi -i 'anullsrc=r=44100:cl=mono' -t 0.1 -c:a pcm_s16le "$tmp\gap.wav"
[IO.File]::WriteAllLines("$tmp\list.txt", $list); & ffmpeg -v error -y -f concat -safe 0 -i "$tmp\list.txt" -c:a libmp3lame -b:a 56k -ac 1 "$out\announcer.mp3"; if ($LASTEXITCODE) { throw 'ffmpeg could not join the lines' }
[IO.File]::WriteAllText("$out\lines.js", "// Made by tools/announcer.ps1. Each line: [start, length] in seconds.`nexport default {`n$($js -join "`n")`n};`n")
Remove-Item -Recurse -Force $tmp
"$k lines, $([math]::Round($at))s, $([math]::Round((Get-Item "$out\announcer.mp3").Length / 1kb))KB, voice: $($pick.DisplayName)"
