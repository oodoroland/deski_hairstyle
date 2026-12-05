import { Plus } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/brand-icons";
import { beforeBuyingMessage, whatsAppLink } from "@/features/shop/order-message";
import { getShop, HOME_REVIEWS, listReviews } from "@/features/shop/shop-api";
import { faqQuestions } from "../faq-questions";
import sectionStyles from "./home-section.module.css";
import styles from "./home-faq.module.css";

/**
 * Honest answers to what holds a shopper back, then a person to ask. Native
 * <details> sharing one name: one answer open at a time, no script needed.
 */
export async function HomeFaq() {
    const [shop, reviews] = await Promise.all([getShop(), listReviews(HOME_REVIEWS)]);
    const questions = faqQuestions(shop, reviews.length > 0);

    return (
        <section id="questions" className={sectionStyles.section} aria-labelledby="faq-title">
            <div className={styles.frame}>
                <div className={styles.side}>
                    <div className={styles.intro}>
                        <p className={styles.eyebrow}>Before you choose</p>
                        <h2 id="faq-title" className={styles.title}>
                            Buying hair online? <span>We get it.</span>
                        </h2>
                        <p className={styles.lead}>
                            Hair is an investment in how you feel. Here are honest answers to what
                            our customers ask before they buy.
                        </p>
                    </div>
                    {shop.whatsappPhone && (
                        <div className={styles.ask}>
                            <p className={styles.askTitle}>Still have a question?</p>
                            <p className={styles.askText}>
                                Message us. A real person replies, and there&rsquo;s no pressure to
                                buy.
                            </p>
                            <a
                                className={styles.askButton}
                                href={whatsAppLink(shop.whatsappPhone, beforeBuyingMessage())}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                <WhatsAppIcon size={18} />
                                Ask us on WhatsApp
                            </a>
                        </div>
                    )}
                </div>
                <div className={styles.list}>
                    {questions.map((item, index) => (
                        <details
                            key={item.id}
                            name="faq"
                            className={styles.item}
                            open={index === 0}
                        >
                            <summary className={styles.question}>
                                {item.question}
                                <span className={styles.icon} aria-hidden>
                                    <Plus size={18} />
                                </span>
                            </summary>
                            <p className={styles.answer}>{item.answer}</p>
                        </details>
                    ))}
                </div>
            </div>
        </section>
    );
}
