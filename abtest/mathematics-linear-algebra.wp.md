Linear algebra is the branch of mathematics concerned with linear equations, linear maps, and their representations through vector spaces and matrices. It serves as a fundamental tool in modern geometry, functional analysis, and most scientific and engineering disciplines. Because linear structures model many physical phenomena, linear algebra is essential for computing and for approximating nonlinear systems through first-order derivatives.

## History

Early methods for solving simultaneous linear equations, now known as Gaussian elimination, appear in the ancient Chinese text The Nine Chapters on the Mathematical Art, where counting rods were used to solve eighteen problems involving two to five equations. In Europe, the introduction of coordinates by René Descartes in 1637 led to Cartesian geometry, where lines and planes are represented by linear equations and their intersections are found by solving linear systems.

Systematic methods using determinants were first considered by Leibniz in 1693, and Gabriel Cramer later provided explicit solutions in 1750, known today as Cramer's rule. Carl Friedrich Gauss further developed elimination methods, initially in the context of geodesia. During the nineteenth and early twentieth centuries, mathematicians developed core results without formally defining abstract vector spaces. Hermann Grassmann published foundational work in 1844, and James Joseph Sylvester coined the term matrix in 1848.

The study of complex numbers and quaternions, discovered by William Rowan Hamilton in 1843, contributed to the concept of linear spaces with bases. Arthur Cayley introduced matrix multiplication and inverse matrices in 1856, enabling the general linear group and treating matrices as aggregate objects. Benjamin Peirce and his son Charles Sanders Peirce advanced linear associative algebra in the 1870s. James Clerk Maxwell's work on electromagnetism connected linear algebra to field theory and tangent spaces, while Lorentz transformations became central to the history of the subject.

Peano provided the first modern definition of a vector space in 1888, and by 1900 a theory of linear transformations of finite-dimensional vector spaces had emerged. Linear algebra took its modern form in the first half of the twentieth century through generalization as abstract algebra. The advent of computers spurred research into efficient algorithms for Gaussian elimination and matrix decompositions, establishing linear algebra as essential for modeling and simulation.

## Vector Spaces

Historically, linear algebra was taught through systems of linear equations and matrices. Modern mathematics generally prefers the presentation through vector spaces because it is more general, extending beyond finite dimensions, and conceptually simpler, though more abstract.

A vector space over a field F, commonly the real or complex numbers, consists of a set V equipped with two binary operations. Elements of V are called vectors, and elements of F are called scalars. Vector addition combines any two vectors v and w to produce v + w, while scalar multiplication combines a scalar a and a vector v to produce av. These operations must satisfy axioms that make V an abelian group under addition. Elements of a vector space may be tuples, sequences, functions, polynomials, or matrices, and linear algebra studies properties common to all such spaces.

## Linear Maps

Linear maps are functions between vector spaces that preserve vector-space structure. Given vector spaces V and W over a field F, a linear map T from V to W satisfies T(u + v) = T(u) + T(v) and T(av) = aT(v) for all vectors u, v in V and scalars a in F. An equivalent condition is T(au + bv) = aT(u) + bT(v). When V and W are the same space, the map is called a linear operator.

A bijective linear map is an isomorphism, meaning two isomorphic vector spaces are essentially indistinguishable by linear algebra properties. A central question is determining whether a linear map is an isomorphism, and if not, identifying its range and kernel—the set of vectors mapped to zero. These questions can be addressed using Gaussian elimination or related algorithms.

## Subspaces, Span, and Basis

A linear subspace is a subset of a vector space that is itself a vector space under the induced operations. For a subset W of V to be a subspace, it must contain u + v and au for every u, v in W and scalar a in F. The image and kernel of a linear map are examples of linear subspaces.

The span of a set of vectors is the collection of all linear combinations of those vectors and forms the smallest subspace containing them. A set of vectors is linearly independent if no vector lies in the span of the others, or equivalently if the only linear combination yielding the zero vector uses all zero coefficients. A spanning set that is linearly independent is called a basis. Bases are simultaneously minimal generating sets and maximal independent sets.

All bases of a vector space have the same cardinality, known as the dimension. Two vector spaces over the same field are isomorphic exactly when they have the same dimension. A space with a finite basis is finite-dimensional. For subspaces U of V, the dimension of U is at most that of V, with equality implying U equals V. For two subspaces U1 and U2, the dimension of their sum equals the sum of their dimensions minus the dimension of their intersection.

## Matrices

Matrices provide explicit tools for manipulating finite-dimensional vector spaces and linear maps. Given a basis of an m-dimensional vector space V, each vector corresponds uniquely to a coordinate vector in Fm. This establishes an isomorphism between V and Fm, allowing vectors to be represented as column matrices.

If W is another finite-dimensional vector space with its own basis, a linear map from W to V is determined by its values on the basis elements of W. These values can be arranged into a matrix with m rows and n columns. Matrix multiplication is defined so that the product of matrices corresponds to the composition of linear maps, and multiplying a matrix by a column vector yields the image of that vector under the map. Thus, finite-dimensional vector spaces and matrices are two languages for the same concepts.

Matrices representing the same linear transformation in different bases are called similar. Two matrices are similar precisely when one can be transformed into the other through a change of basis.

Related: Matrix (mathematics) | Vector space | Linear equation | Gaussian elimination | Linear map | Determinant