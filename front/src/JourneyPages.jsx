import { t, useLanguage, formatDate, formatNumber, translateMessage } from './i18n'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import RailIllustration from './RailIllustration'
import { deriveWorld, sceneFile } from './world'
import { ArrowRight, Plus } from 'lucide-react'
import { api } from './api'
import './ticket.css'

export function CreateJourney({ embedded = false, onCreated }) {
  useLanguage()

  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submitting = useRef(false)
  const [durationMinutes, setDurationMinutes] = useState(60)
  const [plannedBreaks, setPlannedBreaks] = useState([])
  async function submit(event) {
    event.preventDefault()
    if (submitting.current) return
    submitting.current = true
    setBusy(true)
    setError('')
    const data = Object.fromEntries(new FormData(event.currentTarget))
    const duration_minutes = Number(data.hours) * 60 + Number(data.minutes)
    if (duration_minutes < 1 || duration_minutes > 43200) {
      setError(t('ui.choose_a_duration_between_1_minute_and_30_days'))
      setBusy(false)
      submitting.current = false
      return
    }
    try {
      await api.post('/journeys/', {
        title: data.title.trim(),
        description: data.description.trim(),
        starting_station: data.starting_station.trim(),
        destination_station: data.destination_station.trim(),
        duration_minutes,
        planned_breaks:
          duration_minutes >= 60
            ? plannedBreaks.map((item) => ({
                at_minutes: Number(item.at_minutes),
                duration_minutes: Number(item.duration_minutes),
              }))
            : [],
      })
      if (onCreated) await onCreated()
      else navigate('/dashboard')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
      submitting.current = false
    }
  }
  const total =
    durationMinutes +
    (durationMinutes >= 60
      ? plannedBreaks.reduce((sum, item) => sum + Number(item.duration_minutes), 0)
      : 0)
  const printedTime = [Math.floor(total / 60), total % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
  return (
    <div className={`create-layout ticket-office ${embedded ? 'create-embedded' : ''}`}>
      <form className="create-form rail-ticket" onSubmit={submit}>
        <div className="ticket-fields">
          <header className="ticket-head">
            <span>✦ LAST TRAIN</span>
            <span>{t('ui.your_ticket')}</span>
          </header>
          <div className="form-stack">
            <label>
              <span>{t('ui.journey_name')}</span>
              <input
                name="title"
                required
                maxLength="120"
                placeholder={t('ui.final_exams_a_new_project_a_quiet_afternoon')}
              />
            </label>
            <div className="field-row ticket-stations">
              <label>
                <span>{t('ui.starting_station')}</span>
                <input
                  name="starting_station"
                  required
                  maxLength="80"
                  defaultValue={t('ui.departure')}
                />
              </label>
              <label>
                <span>{t('ui.destination_station')}</span>
                <input
                  name="destination_station"
                  required
                  maxLength="80"
                  placeholder={t('ui.your_destination')}
                />
              </label>
            </div>
            <div className="field-row duration-row">
              <label>
                <span>{t('ui.hours')}</span>
                <input
                  type="number"
                  name="hours"
                  min="0"
                  max="720"
                  defaultValue="1"
                  required
                  onChange={(event) =>
                    setDurationMinutes(
                      Number(event.target.value) * 60 +
                        Number(event.target.form.elements.minutes.value),
                    )
                  }
                />
              </label>
              <label>
                <span>{t('ui.minutes')}</span>
                <input
                  type="number"
                  name="minutes"
                  min="0"
                  max="59"
                  defaultValue="0"
                  required
                  onChange={(event) =>
                    setDurationMinutes(
                      Number(event.target.form.elements.hours.value) * 60 +
                        Number(event.target.value),
                    )
                  }
                />
              </label>
            </div>
            <label>
              <span>
                {t('ui.what_are_you_working_toward')} <em>{t('ui.optional')}</em>
              </span>
              <textarea
                name="description"
                maxLength="2000"
                rows="2"
                placeholder={t('ui.a_note_to_your_future_self')}
              />
            </label>
            {durationMinutes >= 60 && (
              <div className="break-planner">
                <div className="break-planner-heading">
                  <strong>{t('rail.breaks')}</strong>
                  <button
                    type="button"
                    className="button subtle"
                    disabled={plannedBreaks.length >= 8}
                    onClick={() =>
                      setPlannedBreaks((old) => [
                        ...old,
                        {
                          at_minutes: Math.max(
                            1,
                            Math.floor((durationMinutes * (old.length + 1)) / (old.length + 2)),
                          ),
                          duration_minutes: 10,
                        },
                      ])
                    }
                  >
                    <Plus size={15} />
                    {t('rail.add_break')}
                  </button>
                </div>
                {plannedBreaks.map((item, index) => (
                  <div className="field-row break-row" key={index}>
                    <label>
                      <span>{t('rail.break_at')}</span>
                      <input
                        type="number"
                        min="1"
                        max={durationMinutes - 1}
                        value={item.at_minutes}
                        onChange={(event) =>
                          setPlannedBreaks((old) =>
                            old.map((part, i) =>
                              i === index ? { ...part, at_minutes: event.target.value } : part,
                            ),
                          )
                        }
                        required
                      />
                    </label>
                    <label>
                      <span>{t('rail.break_length')}</span>
                      <input
                        type="number"
                        min="1"
                        max="120"
                        value={item.duration_minutes}
                        onChange={(event) =>
                          setPlannedBreaks((old) =>
                            old.map((part, i) =>
                              i === index
                                ? { ...part, duration_minutes: event.target.value }
                                : part,
                            ),
                          )
                        }
                        required
                      />
                    </label>
                    <button
                      type="button"
                      className="button subtle"
                      onClick={() => setPlannedBreaks((old) => old.filter((_, i) => i !== index))}
                      aria-label={t('rail.remove_break')}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
            {error && (
              <p className="error-box" role="alert">
                {translateMessage(error)}
              </p>
            )}
          </div>
        </div>
        <aside className="ticket-stub">
          <div className="ticket-print" aria-hidden="true">
            <div className="rail-emblem">
              <svg viewBox="0 0 48 28" fill="currentColor" shapeRendering="crispEdges">
                <path
                  d="M2 4h18v3h-2v9h5V9h10V7h-2V4h9v3h-2v3h3v8h3v3H2v-4h2V7H2zm6 4v6h6V8z"
                  fillRule="evenodd"
                />
                <path d="M6 21h8v4H6zm13 0h8v4h-8zm13 0h7v4h-7zM1 26h46v2H1zM30 0h6v2h-6zm-9 1h6v2h-6z" />
              </svg>
            </div>
          </div>
          <div className="ticket-time">
            <span>{t('ui.travel_time')}</span>
            <output>{printedTime}</output>
          </div>
          <div className="punch-strip" aria-hidden="true" />
          <button className="button primary" disabled={busy}>
            {busy ? t('ui.departing') : t('ui.begin_journey')} <ArrowRight size={17} />
          </button>
        </aside>
      </form>
    </div>
  )
}

function JourneyPrint({ journey }) {
  const scene = deriveWorld(journey).region?.scene
  const art = scene === 'valley' ? 'valley-sunset.png' : sceneFile(scene)
  return (
    <div className="history-icon" aria-hidden="true">
      <img loading="lazy" src={'/art/' + art} alt="" />
      <span>№ {String(journey.id).padStart(4, '0')}</span>
    </div>
  )
}

export function HistoryPage() {
  useLanguage()

  const [items, setItems] = useState([])
  const [next, setNext] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  async function load(path = '/journeys/', append = false) {
    setLoading(true)
    try {
      const data = await api.get(path)
      setItems((old) => (append ? [...old, ...data.results] : data.results))
      setNext(
        data.next
          ? new URL(data.next).pathname.replace('/api', '') + new URL(data.next).search
          : null,
      )
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => {
    load()
  }, [])
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">{t('ui.the_miles_behind_you')}</span>
          <h1>
            {t('ui.journey_history')}
            <span className="heading-star">✦</span>
          </h1>
          <p>{t('ui.a_record_of_every_departure_and_every_arrival')}</p>
        </div>
        <Link to="/journeys/new" className="button secondary">
          <Plus size={16} />
          {t('ui.new_journey')}{' '}
        </Link>
      </div>
      {error && (
        <p className="error-box" role="alert">
          {translateMessage(error)}
        </p>
      )}
      {items.length ? (
        <div className="history-list">
          {items.map((j) => (
            <article className="panel history-card" key={j.id}>
              <JourneyPrint journey={j} />
              <div>
                <span className="eyebrow">
                  {formatDate(j.started_at)} · {t('status.' + j.status).toUpperCase()}
                </span>
                <h2>{j.title}</h2>
                <p>
                  {j.starting_station} <ArrowRight size={14} /> {j.destination_station}
                </p>
              </div>
              <div className="history-progress">
                <strong>{Math.round(j.progress)}%</strong>
                <div className="progress-track">
                  <span style={{ width: `${j.progress}%` }} />
                </div>
                <small>
                  {Math.floor(j.duration_minutes / 60)}
                  {t('ui.h')} {j.duration_minutes % 60}
                  {t('ui.m')}{' '}
                </small>
                <small>
                  {t('rail.distance')}: {formatNumber(((j.distance_meters || 0) / 1000).toFixed(1))}{' '}
                  {t('rail.km')} · {t('rail.rest')}: {Math.floor((j.break_seconds || 0) / 60)}{' '}
                  {t('ui.m')}
                </small>
                <Link to={`/atlas?journey=${j.id}`}>{t('rail.open_atlas')}</Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        !loading && (
          <div className="panel empty-state">
            <RailIllustration kind="train" />
            <h2>{t('ui.no_journeys_yet')}</h2>
            <p>{t('ui.your_first_one_is_waiting_at_the_platform')}</p>
            <Link to="/journeys/new" className="button primary">
              {t('ui.set_off')} <ArrowRight size={16} />
            </Link>
          </div>
        )
      )}
      {loading && <p className="muted">{t('ui.loading_journeys')}</p>}
      {next && !loading && (
        <button className="button secondary load-more" onClick={() => load(next, true)}>
          {t('ui.load_more')}{' '}
        </button>
      )}
    </>
  )
}
