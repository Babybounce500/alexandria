Information entropy quantifies the average uncertainty associated with the possible states of a random variable. It measures the expected amount of information required to describe the outcome of a variable based on its probability distribution. Introduced by Claude Shannon in 1948, this concept forms a cornerstone of information theory and provides a mathematical limit for the lossless compression of data.

## Definition

For a discrete random variable X that takes values from a set 𝒳 according to a probability distribution p, entropy is defined as the expected value of the self-information of the variable. Mathematically, it is expressed as the negative sum of each probability multiplied by the logarithm of that probability across all possible values. The base of the logarithm determines the unit of measurement: base 2 yields bits, base e yields nats, and base 10 yields bans. If a probability is zero, the corresponding term in the sum is treated as zero, consistent with the limit of probability times the logarithm of probability as probability approaches zero from the positive side.

Entropy can also be defined for two variables as conditional entropy, which represents the remaining randomness in one variable given that the value of another variable is known. This is calculated using the joint probability distribution of the two variables and the marginal probability of the conditioning variable.

## Characterization

The entropy formula is derived from several fundamental properties of an information function. First, the information gained from an event must decrease as the probability of that event increases. Second, an event that occurs with certainty provides no information. Third, the information obtained from two independent events is the sum of the information obtained from each event individually. Finally, the information function must be twice continuously differentiable.

Shannon demonstrated that the only function satisfying these properties is the negative logarithm of the probability. The choice of the constant in this function corresponds to the choice of the logarithm base, which determines whether the result is measured in bits, nats, or bans. These units are constant multiples of one another. Importantly, entropy depends only on the probabilities of events and not on the semantic meaning of the messages themselves.

## Measure Theory

Entropy can be formalized using measure theory. Given a probability space, the surprisal of an event is defined as the negative natural logarithm of the measure of that event. The expected surprisal is the product of the event's measure and its surprisal. An almost partition is a collection of disjoint events whose union has a measure of one. The entropy of such a partition is the sum of the expected surprisals of its events. The entropy of a sigma-algebra is the supremum of the entropies of all almost partitions contained within it, and the entropy of the probability space is the entropy of the sigma-algebra containing all measurable subsets.

## Examples

A common example involves a coin toss. If a coin is fair, the probability of heads or tails is one-half, resulting in maximum uncertainty and an entropy of one bit. If the coin is biased, such as having a 70 percent chance of heads, the uncertainty decreases and the entropy drops below one bit. In the extreme case of a double-headed coin, there is no uncertainty, and the entropy is zero.

Entropy is also applied to data compression. For instance, when transmitting four characters with equal probability, two bits are required per character. However, if one character occurs much more frequently than the others, variable-length codes can be used to assign shorter codes to frequent characters and longer codes to rare ones. This reduces the average number of bits needed per character. Similarly, natural language text has relatively low entropy because certain letters and combinations of letters occur far more frequently than others, making the text partially predictable.

## Relation to Other Fields

Information entropy is directly analogous to entropy in statistical thermodynamics. When the values of a random variable represent the energies of microstates, the formula for Gibbs entropy is formally identical to Shannon's formula. The concept also extends to continuous random variables through differential entropy. Beyond communication, entropy is relevant to combinatorics and machine learning, where it serves as a measure of uncertainty or disorder within a system.

Related: Data compression | Claude Shannon | Noisy-channel coding theorem | Statistical thermodynamics | Self-information | Differential entropy