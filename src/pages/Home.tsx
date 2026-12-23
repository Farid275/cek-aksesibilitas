import { useEffect } from 'react'
import { motion } from 'motion/react'
import { useLoaderData, useLocation } from 'react-router'
import type { SiteIndex } from '../../shared/types.ts'
import { PEOPLE, ruleText } from '../../shared/rules.ts'
import AddressForm from '../components/AddressForm.tsx'
import FourWays from '../components/FourWays.tsx'
import { usePageTitle } from '../components/Layout.tsx'
import LivingText from '../components/LivingText.tsx'
import SampleCheck from '../components/SampleCheck.tsx'
import SiteList from '../components/SiteList.tsx'
import type { HomeData } from '../lib/data.ts'

export default function Home() {
  const { index, sample } = useLoaderData<HomeData>()
  const { hash, key } = useLocation()
  usePageTitle('')

  useEffect(() => {
    if (hash) document.querySelector(hash)?.scrollIntoView()
  }, [hash, key])

  return (
    <>
      <section className="hero">
        <div className="hero-head">
          <h1 tabIndex={-1}>
            <LivingText lines={['Cek apakah sebuah situs', 'bisa dipakai semua orang']} spoken="Cek apakah sebuah situs bisa dipakai semua orang" />
          </h1>
          <p>
            Aksesibilitas artinya situs tetap bisa dipakai orang yang sulit melihat, tidak memakai mouse, atau
            mengandalkan pembaca layar. Tempel alamatnya, lalu lihat masalahnya dan cara memperbaikinya.
          </p>
        </div>
        <div className="bench">
          <AddressForm />
          {sample && <SampleCheck data={sample} />}
        </div>
      </section>
      <FourWays />
      <SiteList index={index} />
      <Common index={index} />
    </>
  )
}

function Common({ index }: { index: SiteIndex }) {
  const total = index.sites.length
  return (
    <section className="common" aria-labelledby="common-title">
      <h2 id="common-title">Kesalahan yang terus berulang</h2>
      <ul>
        {index.common.map(({ rule, sites }) => {
          const text = ruleText(rule)
          return (
            <li key={rule}>
              <h3>{text.title}</h3>
              <p>{text.who.map((w, i) => (i ? PEOPLE[w].toLowerCase() : PEOPLE[w])).join(', ')}</p>
              <p className="common-count">
                {sites} dari {total} situs
              </p>
              <motion.div className="dots" aria-hidden="true" initial="off" whileInView="on" viewport={{ once: true, amount: 0.6 }}>
                {Array.from({ length: total }, (_, i) => (
                  <motion.i
                    key={i}
                    className={i < sites ? 'is-hit' : ''}
                    variants={{ off: { scale: 0.2 }, on: { scale: 1 } }}
                    transition={{ type: 'spring', stiffness: 320, damping: 18, delay: i * 0.028 }}
                  />
                ))}
              </motion.div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
