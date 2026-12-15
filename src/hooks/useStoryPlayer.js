import { useEffect, useMemo, useRef, useState } from 'react';
import { createStoryPlayer, voiceKey } from '../utils/storyAudio';

const IDLE = { status: 'idle', page: 0, source: null, notice: null };

/**
 * Reads a story aloud and says where it is. The story starts again from the
 * first page when its words or language change; a new voice keeps the page.
 * Reading stops when the screen that asked for it goes away.
 *
 * @param {{ texts: string[], language?: string, voice: { kind: 'studio'|'own', id?: string, profileId?: string } }} input
 */
export function useStoryPlayer({ texts, language = 'en', voice }) {
  const [state, setState] = useState(IDLE);
  const playerRef = useRef(null);
  const storyKey = useMemo(() => `${language}|${(texts || []).join('␞')}`, [texts, language]);
  const voiceId = voiceKey(voice);

  useEffect(() => {
    const player = createStoryPlayer(setState);
    playerRef.current = player;
    return () => {
      player.destroy();
      playerRef.current = null;
    };
  }, []);

  useEffect(() => {
    playerRef.current?.setStory(texts, language);
    // The key stands for the words and the language.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storyKey]);

  useEffect(() => {
    playerRef.current?.setVoice(voice);
    // The id stands for the voice.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voiceId]);

  const controls = useMemo(() => ({
    play: (page) => playerRef.current?.play(page),
    pause: () => playerRef.current?.pause(),
    resume: () => playerRef.current?.resume(),
    stop: () => playerRef.current?.stop(),
    seek: (page) => playerRef.current?.seek(page),
    /** The one button: start, pause, carry on, or start again. */
    toggle: () => {
      const player = playerRef.current;
      if (!player) return;
      const { status } = player.state;
      if (status === 'playing' || status === 'loading') player.pause();
      else if (status === 'paused') player.resume();
      else player.play();
    },
  }), []);

  return { ...state, ...controls, busy: state.status === 'playing' || state.status === 'loading' };
}

export default useStoryPlayer;
