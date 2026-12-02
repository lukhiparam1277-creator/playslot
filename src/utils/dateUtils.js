// Date and Time slot utility helpers for PlaySlot

export const getLocalDateString = (d = new Date()) => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const normalizeDateString = (dateStr) => {
  if (!dateStr) return '';
  const str = String(dateStr).trim();
  // If DD-MM-YYYY or DD/MM/YYYY (common in Indian browser locales)
  const dmyMatch = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmyMatch) {
    const day = String(dmyMatch[1]).padStart(2, '0');
    const month = String(dmyMatch[2]).padStart(2, '0');
    const year = dmyMatch[3];
    return `${year}-${month}-${day}`;
  }
  // If YYYY-MM-DD or YYYY/MM/DD
  const ymdMatch = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (ymdMatch) {
    const year = ymdMatch[1];
    const month = String(ymdMatch[2]).padStart(2, '0');
    const day = String(ymdMatch[3]).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  return str;
};

export const isPastDate = (dateStr) => {
  if (!dateStr) return false;
  const normDate = normalizeDateString(dateStr);
  const todayStr = getLocalDateString();
  return normDate < todayStr;
};

export const isPastSlot = (dateStr, slotTime) => {
  if (!dateStr) return false;
  const normDate = normalizeDateString(dateStr);
  const todayStr = getLocalDateString();

  if (normDate < todayStr) return true;
  if (normDate > todayStr) return false;
  if (!slotTime) return false;

  // Extract start time, e.g. "07:00 AM" from "07:00 AM - 08:00 AM" or "07:00 AM"
  const startPart = slotTime.includes(' - ') ? slotTime.split(' - ')[0].trim() : slotTime.trim();
  const match = startPart.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!match) return false;

  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const meridiem = match[3].toUpperCase();
  if (meridiem === 'PM' && hours < 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;

  const now = new Date();
  const slotDate = new Date();
  slotDate.setHours(hours, minutes, 0, 0);

  return now.getTime() >= slotDate.getTime();
};

export const parseSlotString = (str) => {
  const def = {
    startHour: 11,
    startMin: '00',
    startPeriod: 'PM',
    endHour: 12,
    endMin: '00',
    endPeriod: 'AM'
  };
  if (!str || !str.includes(' - ')) return def;
  const parts = str.split(' - ').map(s => s.trim());
  const startM = parts[0]?.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  const endM = parts[1]?.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!startM || !endM) return def;

  return {
    startHour: parseInt(startM[1], 10),
    startMin: startM[2],
    startPeriod: startM[3].toUpperCase(),
    endHour: parseInt(endM[1], 10),
    endMin: endM[2],
    endPeriod: endM[3].toUpperCase()
  };
};

export const formatSlotString = ({ startHour, startMin, startPeriod, endHour, endMin, endPeriod }) => {
  const sh = String(startHour).padStart(2, '0');
  const eh = String(endHour).padStart(2, '0');
  return `${sh}:${startMin} ${startPeriod} - ${eh}:${endMin} ${endPeriod}`;
};
