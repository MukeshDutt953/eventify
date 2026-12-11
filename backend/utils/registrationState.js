const DAY = 24 * 60 * 60 * 1000;

const getRegistrationState = (event, now = new Date()) => {
  if (event.status !== 'published') {
    return { open: false, state: 'unpublished', message: 'This event is not available' };
  }
  if (event.registrationClosed) {
    return { open: false, state: 'closed', message: 'Registration has been closed by the organizer' };
  }

  const start = new Date(event.registrationStart);
  if (now < start) {
    return {
      open: false,
      state: 'not_started',
      message: `Registration opens on ${start.toISOString().slice(0, 10)}`,
    };
  }

  let end = new Date(event.registrationEnd);
  const isMidnight =
    end.getUTCHours() === 0 &&
    end.getUTCMinutes() === 0 &&
    end.getUTCSeconds() === 0 &&
    end.getUTCMilliseconds() === 0;
  if (isMidnight) end = new Date(end.getTime() + DAY);

  if (now >= end) {
    return { open: false, state: 'ended', message: 'Registration has ended' };
  }
  if (event.registrationCount >= event.maxCapacity) {
    return { open: false, state: 'full', message: 'All seats are taken' };
  }
  return { open: true, state: 'open', message: 'Registration is open' };
};

module.exports = { getRegistrationState };