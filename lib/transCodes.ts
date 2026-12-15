import type { Ref } from "./fieldRefs";

/**
 * Transmission trouble codes (4L80-E), /reference/transmission-codes/. Hand-transcribed from pages
 * 2-392 to 2-401 of TM 9-2320-387-24-1 (PDF pages 444 to 453), read off the page scans.
 * Those pages sit inside the captured section for para. 2-39, Lights tests.
 */
export const CODES_PATH = "/reference/transmission-codes/";

export type TransCode = { code: string; name: string; plain: string; sets: string[]; ref: Ref };

export const CODES: TransCode[] = [
  { code: "21", name: "Throttle Position (TP) High", plain: "Throttle position sensor voltage is too high.", sets: ["Engine is operating", "TP sensor signal is greater than 4.9 volts", "For 1 second"], ref: [448, "2-396"] },
  { code: "22", name: "Throttle Position (TP) Low", plain: "Throttle position sensor voltage is too low.", sets: ["Engine is operating", "TP sensor signal is less than 0.2 volt", "For 1 second"], ref: [448, "2-396"] },
  { code: "24", name: "Transmission Output Speed Sensor (TOSS)", plain: "The module sees no output speed while the engine is revving in gear.", sets: ["Not in P/N", "Circuit voltage is constant", "Engine speed is greater than 3,000 rpm", "Output speed is less than 200 rpm", "TP is between 10% and 100%", "For 3 seconds"], ref: [448, "2-396"] },
  { code: "28", name: "Transmission Range Pressure (TR) Switch", plain: "The range switch inside the transmission reports an impossible gear position.", sets: ["Range signals A and C are both zero volt", "For 2 seconds"], ref: [448, "2-396"] },
  { code: "37", name: "Torque Converter Clutch (TCC) Brake Switch Stuck ON", plain: "The module thinks the brake pedal is always pressed.", sets: ["Circuit 810B is open", "Vehicle speed is between 5 and 20 mph for more than 6 seconds, then above 20 mph for more than 6 seconds", "7 times in total"], ref: [448, "2-396"] },
  { code: "38", name: "TCC Brake Switch Stuck OFF", plain: "The module never sees the brake pedal pressed.", sets: ["Circuit 810B has constant voltage", "Vehicle speed is above 20 mph for more than 6 seconds, then between 5 and 20 mph for more than 6 seconds", "7 times in total"], ref: [448, "2-396"] },
  { code: "39", name: "TCC Stuck OFF", plain: "The torque converter was told to lock up and is still slipping.", sets: ["TCC is commanded ON", "TCC slip speed is greater than 65 rpm", "Range is D3 or D4", "2nd or 3rd gear", "For 2 seconds"], ref: [449, "2-397"] },
  { code: "51", name: "Transmission Control Module (TCM)", plain: "The module itself is faulty. The manual says to replace it (para. 4-45), drive, and check again.", sets: ["Uncorrectable computational error, or an input is in error intermittently"], ref: [449, "2-397"] },
  { code: "52", name: "System Voltage High Long", plain: "The module's supply has been too high for a long time.", sets: ["Ignition is ON and system voltage is greater than 16 volts", "For 109 minutes"], ref: [449, "2-397"] },
  { code: "53", name: "System Voltage High", plain: "The module's supply is far too high.", sets: ["Ignition is ON and system voltage is greater than 19.5 volts", "For 2 minutes"], ref: [449, "2-397"] },
  { code: "58", name: "Transmission Temperature High", plain: "The fluid temperature signal reads impossibly hot. With code 79 as well, check the transmission cooling system.", sets: ["Signal indicates fluid above 304°F (151°C)", "For 1 second"], ref: [449, "2-397"] },
  { code: "59", name: "Transmission Temperature Low", plain: "The fluid temperature signal reads impossibly cold.", sets: ["Signal indicates fluid below -34°F (-37°C)", "For 1 second"], ref: [450, "2-398"] },
  { code: "68", name: "Transmission Component Slipping", plain: "Something is slipping with the torque converter locked.", sets: ["TCC slip speed is greater than 200 rpm", "Fourth gear is indicated", "TCC is locked", "Not in park or neutral", "For 2 seconds", "The page also lists: range switch indicates D3 or D4, and commanded gear indicates 2nd or 3rd"], ref: [450, "2-398"] },
  { code: "69", name: "Torque Converter Clutch (TCC) Stuck ON", plain: "The torque converter stays locked when told to release.", sets: ["TCC slip speed is between -5 and +10 rpm", "TCC solenoid is commanded OFF", "TP sensor signal is greater than 25%"], ref: [450, "2-398"] },
  { code: "71", name: "Engine Speed Sensor Circuit Low", plain: "The module sees almost no engine speed while in gear.", sets: ["Engine speed is less than 50 rpm", "Range indicates R, D4, D3 or D1", "For 2 seconds"], ref: [450, "2-398"] },
  { code: "73", name: "Pressure Control Solenoid (PCS) Current", plain: "The solenoid that sets line pressure (the force motor) is not drawing the current the module commanded.", sets: ["Return amperage differs from the commanded amperage by more than 0.16 amp", "For 1 second"], ref: [451, "2-399"] },
  { code: "74", name: "Transmission Input Speed Sensor (TISS) Circuit", plain: "The module sees no input speed while the truck is moving.", sets: ["Not in park or neutral", "Engine speed is greater than 300 rpm", "Output speed is greater than 200 rpm", "Input speed is less than 50 rpm", "For 2 seconds"], ref: [451, "2-399"] },
  { code: "75", name: "System Voltage Low", plain: "The module's supply is too low.", sets: ["Ignition is ON", "Feed voltage is below a limit that rises with temperature: 7.3 volts at -40°F, 10.3 volts at 194°F, 11.7 volts at 302°F", "Engine speed is greater than 1,000 rpm", "For 4 seconds"], ref: [451, "2-399"] },
  { code: "79", name: "Transmission Fluid Overtemp", plain: "The transmission fluid has been too hot for a long time.", sets: ["Fluid temperature is greater than 295°F (146°C)", "For 30 minutes"], ref: [451, "2-399"] },
  { code: "81", name: "2-3 Shift Solenoid Circuit Fault", plain: "The 2-3 shift solenoid circuit is not responding.", sets: ["Solenoid commanded ON and voltage stays high, or commanded OFF and voltage stays low", "For 2 seconds"], ref: [452, "2-400"] },
  { code: "82", name: "1-2 Shift Solenoid Circuit Fault", plain: "The 1-2 shift solenoid circuit is not responding.", sets: ["Solenoid commanded ON and voltage stays high, or commanded OFF and voltage stays low", "For 2 seconds"], ref: [452, "2-400"] },
  { code: "83", name: "TCC Solenoid (PWM) Circuit Fault", plain: "The torque converter clutch solenoid circuit is not responding.", sets: ["Solenoid commanded ON and voltage stays high, or commanded OFF and voltage stays low", "For 2 seconds"], ref: [452, "2-400"] },
  { code: "85", name: "Undefined Ratio Error", plain: "Input and output speeds do not match any gear.", sets: ["TP is greater than 25%", "Not in park, neutral or 4th gear", "Engine speed is greater than 300 rpm", "Vehicle speed is greater than 7 mph", "Calculated ratio is outside the limits: 1st 2.38 to 2.63, 2nd 1.43 to 1.58, 3rd 0.95 to 1.05, reverse 1.97 to 2.17", "For 2 seconds"], ref: [453, "2-401"] },
  { code: "86", name: "Low Ratio Error", plain: "The ratio is wrong for 1st or 2nd gear.", sets: ["Not in park, reverse or neutral", "Engine speed is greater than 300 rpm", "TP is greater than 25%", "Vehicle speed is greater than 7 mph", "Ratio is less than 1.06 in 1st or 2nd gear", "For 2 seconds"], ref: [453, "2-401"] },
  { code: "87", name: "High Ratio Error", plain: "The ratio is wrong for the gear selected.", sets: ["TP is greater than 25%", "Not in park, reverse or neutral", "Engine speed is greater than 300 rpm", "Vehicle speed is greater than 7 mph", "Transmission temperature is greater than 68°F (20°C)", "For 2 seconds"], ref: [453, "2-401"] },
];
export const codeId = (c: string) => `code-${c}`;
